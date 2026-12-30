"""Learn, then certify (v8). The analyst's checks are split in two. Targeted checks go to flows that the current scores rank highest; a small model is refitted on the verdicts after every round and ranks the window anew.
Then the ranking is frozen and a fresh random audit of the flows not yet checked sets the threshold (Proposition 5: the bound of the audited threshold holds whatever the targeted checks did)."""
import numpy as np; from sklearn.ensemble import ExtraTreesClassifier; from audit import audit
def ranks(s,r): n=len(s); o=np.lexsort((r.rand(n),-s)); x=np.empty(n); x[o]=-np.log((np.arange(n)+.5)/n); return x
def spread(Z,o,q,r):
    """One flow from each of q clusters of the candidates (v9), so that many look-alike flows cannot use up the checks."""
    from sklearn.cluster import MiniBatchKMeans; A=np.sign(Z)*np.log1p(np.abs(Z)); A=(A-A.mean(0))/(A.std(0)+1e-6); g=MiniBatchKMeans(q,n_init=1,random_state=int(r.randint(1<<30)),batch_size=1024).fit_predict(A)
    i=[r.choice(o[g==c]) for c in np.unique(g)]; rest=np.setdiff1d(o,i); return np.r_[i,r.permutation(rest)[:q-len(i)]].astype(int)
def mix(X,o,q,r): a=r.permutation(o[:max(len(o)*3//10,q)])[:q//2]; c=np.setdiff1d(o,a); return np.r_[a,spread(X[c],c,q-len(a),r)].astype(int)
def learn(X,R,S,bad,r,T=100,rounds=5,top=.03,nref=5000,trees=100,mode='both',pick='top',hold=None,stack=False):
    """X: window; R: older verified flows; S: list of scores of the window; bad(i): verdicts. Returns the frozen score, the checked mask, the verdicts and, for the comparison without a certificate, the model's scores of the older verified flows in hold."""
    n=len(X); E=[ranks(s,r) for s in S]; ck=np.zeros(n,bool); v=np.zeros(n,bool); cur=E; k=max(int(top*n),50); m=T//rounds; F=X; Rr=R[r.permutation(len(R))[:nref]]; f=None; g=None
    if stack:      # v10: the ranks of the first scores are features too; an older verified flow gets the rank that a random benign flow would have
        q=max(1,X.shape[1]//8); F=np.concatenate([X,np.repeat(np.column_stack(E),q,1)],1); Rr=np.concatenate([Rr,np.repeat(r.exponential(1,(len(Rr),len(E))),q,1)],1)
    for t in range(rounds):
        lists=E if f is None else [f]+(E if mode=='both' else [])
        if pick=='random': i=r.permutation(np.where(~ck)[0])[:m]; ck[i]=True; v[i]=bad(i); lists=[]
        if pick=='uncertain' and f is not None: c=np.where(~ck)[0]; i=c[np.argsort(np.abs(f[c]-.5)+1e-9*r.rand(len(c)))[:m]]; ck[i]=True; v[i]=bad(i); lists=[]
        for j,e in enumerate(lists):
            q=m//len(lists)+(j<m%len(lists)); c=np.where(~ck)[0]; o=c[np.argsort(-e[c],kind='stable')[:k]]; i=r.permutation(o)[:q] if pick not in('spread','mix') else spread(X[o],o,q,r) if pick=='spread' else mix(X,o,q,r); ck[i]=True; v[i]=bad(i)
        P=np.where(ck&v)[0]; N=np.where(ck&~v)[0]
        if len(P)==0: f=g=None; continue
        XT=np.concatenate([F[P],F[N],Rr]); y=np.r_[np.ones(len(P)),np.zeros(len(N)+len(Rr))]; w=np.r_[np.full(len(P),1/len(P)),np.full(len(N),.5/max(len(N),1)),np.full(len(Rr),.5/len(Rr))]
        g=ExtraTreesClassifier(trees,min_samples_leaf=1,max_features='sqrt',n_jobs=1,random_state=int(r.randint(1<<30))).fit(XT,y,sample_weight=w*len(y)); f=g.predict_proba(F)[:,1]
    base=np.max(E,0)
    out=(base if f is None else f+1e-6*base),ck,v
    return out if hold is None else out+(None if g is None else g.predict_proba(hold)[:,1],)
def certify(f,ck,bad,a,r,cap=400,nben=199,rank=2,base=.01,confirm=False):
    """Random audit of the flows that were not checked yet. confirm: the benign verdicts that would set the threshold are looked at a second time, from the top, until rank of them are confirmed."""
    i=np.where(~ck)[0]; n=len(i); K=n if a>=base else int(round(n*a/base)); o=i[np.lexsort((r.rand(n),-f[i]))][:K]; p=r.permutation(K)[:cap-int(ck.sum())]; b=~bad(o[p]); e=np.cumsum(b); j=int(np.searchsorted(e,nben))+1 if e[-1]>=nben else len(p); p,b=p[:j],np.sort(p[:j][b[:j]]); c=ck.copy(); c[o[p]]=True
    if confirm:
        q=[]
        for x in b:
            if not bad(o[[x]])[0]: q.append(x)
            if len(q)==rank: break
        b=np.array(q,int)
    h=np.zeros(len(f),bool); h[o[:K if len(b)<rank else b[rank-1]]]=True; return h,c
def guard(f,g,ck,v,a,r,base=.01):
    """v10: final ranking = learned rank + weight x rank of the supervised score g. The weight is how well g orders the flows checked so far (2 AUC - 1, not below 0; 1 if only one kind was found), times sqrt(budget/1%). It uses targeted verdicts only, so the ranking is fixed before the random audit."""
    from sklearn.metrics import roc_auc_score
    F,G=ranks(f,r),ranks(g,r); u=max(0.,2*roc_auc_score(v[ck],G[ck])-1) if 0<v[ck].sum()<ck.sum() else 1.
    return F+u*np.sqrt(min(1.,a/base))*G
