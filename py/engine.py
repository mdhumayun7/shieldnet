"""Runs the pipeline of the study on one window and reports what goes into and comes out of every step.
Nothing is reimplemented here: the steps call lagged.novelty, learn.learn, learn.guard, learn.certify, audit.audit, second.Pool, adversary.mimic and adversary.noise. This file loads the flows, plays the analyst with the labels of the recording, and listens."""
import json,time; import numpy as np, lightgbm as lgb
import learn as L; from audit import audit; from lagged import novelty; from second import Pool,bh; from fusion import cq,cp,ev,norm,A as ALERT,B as BLOCK; from models_v3 import KM,bt,LGBKW; from adversary import mimic,noise; import rule5 as v5
SEED=0; CONDITIONS=['clean','mimic 0.5','mimic 1','noise benign 500','noise benign 2000','noise attack 2000','twin benign 20','twin benign 100','few 50','few 20','poison 0.1%','poison 1%']
class Watch(L.ExtraTreesClassifier):
    """The same model; the scores it gives to the window are passed on after every refit."""
    seen=None
    def predict_proba(s,X):
        p=super().predict_proba(X)
        if Watch.seen is not None: Watch.seen(p[:,1])
        return p
L.ExtraTreesClassifier=Watch
class Flows:
    """One recording: older verified flows (five blocks), the benign flows of the window, the attack flows, the trained classifier."""
    def __init__(s,src,attack,base,part):
        s.src,s.attack=src,attack; s.feats=[str(a) for a in base['feats']]; s.col=base['col'].tolist(); s.R0=[q.copy() for q in np.split(base['older'].T,5)]; s.B=base['window'].T.copy(); s.A0=part['attack'].T.copy(); s.unit=int(part['unit']); s.model=lgb.Booster(model_str=part['model'].tobytes().decode())
    def score(s,X): return bt(lambda k:s.model.predict(X[k],num_threads=1),len(X))
class Own(Flows):
    """A visitor's file: older verified flows, a window with verdicts, and, if there are any, flows of known attacks to train the classifier of the study on (same settings)."""
    def __init__(s,feats,older,window,attack,known):
        s.src,s.attack,s.unit='own','own',0; s.feats=list(feats); s.col=[j for j in range(older.shape[1]) if np.ptp(np.concatenate([older[:,j],window[:,j]]))>0]; s.R0=np.array_split(older,5); s.B=window[~attack]; s.A0=window[attack]; s.model=None
        if len(known)>=20: X=np.concatenate([older,known])[:,s.col]; s.model=lgb.LGBMClassifier(n_jobs=1,random_state=SEED,verbose=-1,**LGBKW).fit(X,np.r_[np.zeros(len(older),int),np.ones(len(known),int)]).booster_
def run(F,o,emit):
    """F: Flows; o: options; emit(step, dict): called as soon as a step is finished."""
    a=float(o.get('budget',.01)); rule=o.get('rule','hardened'); cond=o.get('attacker','clean'); T=int(o.get('checks',100)); err=float(o.get('errors',0)); single=o.get('certificate')=='window'; draw=int(o.get('draw',0)); u=F.unit; t0=time.time(); clock=lambda:round(time.time()-t0,2)
    # 1. the window. Conditions of the attacker are those of code/adv_eval.py, with the same random numbers
    ci=CONDITIONS.index(cond) if cond in CONDITIONS else 0; r=np.random.RandomState([SEED,u,0,ci,9]); A=F.A0; RB=[q.copy() for q in F.R0]; dec=None; dv=False; before=None
    if cond.startswith('few'): A=F.A0[r.permutation(len(F.A0))[:int(cond.split()[1])]]
    if cond.startswith('mimic'): A=mimic(F.A0,np.concatenate(F.R0),float(cond.split()[1]),F.feats,F.src,r); before=F.A0
    if cond.startswith('poison'):
        for q in RB: n=int(round(float(cond.split()[1][:-1])/100*len(q))); q[r.permutation(len(q))[:n]]=F.A0[r.randint(0,len(F.A0),n)]
    if cond.startswith('noise'): dec=noise(np.concatenate(F.R0),int(cond.split()[2]),r); dv=cond.split()[1]=='attack'
    if cond.startswith('twin'): dec=F.A0[r.randint(0,len(F.A0),int(cond.split()[2]))]
    nd=0 if dec is None else len(dec); W=np.concatenate([F.B,A]+([] if dec is None else [dec])); att=np.r_[np.zeros(len(F.B),bool),np.ones(len(A),bool),np.full(nd,dv)]; main=np.r_[np.zeros(len(F.B),bool),np.ones(len(A),bool),np.zeros(nd,bool)]; kind=(att|main).astype('uint8')+2*np.r_[np.zeros(len(F.B)+len(A),bool),np.ones(nd,bool)].astype('uint8')
    U=W[:,F.col]; RB=[q[:,F.col] for q in RB]; R=np.concatenate(RB); n=len(U); place=np.random.RandomState(4321).permutation(n)      # place: where a flow stands in the picture; the detectors never see it
    emit('window',dict(n=n,attacks=int(main.sum()),decoys=nd,older=len(R),blocks=len(RB),features=F.feats,used=[F.feats[j] for j in F.col],kind=kind,place=place.astype('int32'),flows=W.astype('float32'),older_sample=np.concatenate(F.R0)[::12500].astype('float32'),before=None if before is None else before[:4].astype('float32'),after=None if before is None else A[:4].astype('float32'),t=clock()))
    # 2. supervised score
    def outcome(h,ck):
        q=~ck; return dict(found=int((h&q&main).sum()),of=int((q&main).sum()),false=int((h&q&~att).sum()),flows=n,checked=int(ck.sum()),alarms=int((h&q).sum()),taught=int((ck&main).sum()))
    no=np.zeros(n,bool); g=None
    if F.model is not None: g=F.score(U); c=F.score(R[-5000:]); th=float(cq(c,a)); h0=g>th; emit('supervised',dict(score=g.astype('float32'),threshold=th,alarm=h0.astype('uint8'),trees=F.model.num_trees(),result=outcome(h0,no),t=clock()))
    # 3. novelty score
    s=novelty(RB,U,SEED); emit('novelty',dict(score=s.astype('float32'),t=clock()))
    # the analyst: the label of the recording, wrong with probability err
    S=[s] if g is None else [s,g]
    log=[]; new=[]; found=[0,0]; m=T//5
    code={'hardened':77,'guarded':78,'base':77}[rule]; seed=[SEED,u,0,code]
    if cond!='clean': seed=[SEED,u,0,ci,77]
    if T!=100: seed=[SEED,u,0,85,T]
    if draw: seed=seed+[draw]
    rr=np.random.RandomState(seed)
    def bad(i):
        v=att[i] if not err else att[i]^(rr.rand(len(i))<err); log.append((np.asarray(i).copy(),np.asarray(v).copy()))
        if Watch.seen is not None:
            new.append(log[-1]); found[1]+=int(v.sum())
            if sum(len(x[0]) for x in new)>=m and not found[1]: seen(None)      # no attack found so far: nothing to fit yet, the next round asks the first rankings again
        return v
    kw=dict(hardened=dict(pick='spread',top=.10),guarded=dict(pick='spread',top=.10,stack=True),base={})[rule]; k=int(main.sum()) or 1
    def seen(p):
        i=np.concatenate([x[0] for x in new]); v=np.concatenate([x[1] for x in new]); new.clear(); found[0]+=1
        emit('round',dict(number=found[0],checked=i.astype('int32'),verdict=v.astype('uint8'),score=None if p is None else p.astype('float32'),top=0 if p is None else int(main[np.argsort(-p,kind='stable')[:k]].sum()),k=k,attacks=found[1],t=clock()))
    # 4. learn
    if T: Watch.seen=seen; f,ck,v=L.learn(U,R,S,bad,rr,T=T,**kw); Watch.seen=None; log.clear()
    else: f=np.max([L.ranks(x,rr) for x in S],0); ck=np.zeros(n,bool); v=ck
    # 5. freeze, 6. certify. The study audits at 1% first and then at 0.1%, with the same stream of random numbers
    for b in((.01,) if a==.01 else (.01,.001)):
        z=L.guard(f,g,ck,v,b,rr) if rule=='guarded' and g is not None else f; log.clear(); taught=int(ck.sum())
        if single: h,cc=L.certify(z,ck,bad,b,np.random.RandomState([SEED,u,0,82,int(b*1e4)]+([draw] if draw else [])),cap=500,nben=299,rank=1,confirm=True)
        else: h,cc=L.certify(z,ck,bad,b,rr,cap=300+T if T!=100 else 400,confirm=True)
    emit('frozen',dict(score=z.astype('float32'),taught=ck.astype('uint8'),n_taught=taught,found=int((ck&main).sum()),t=clock()))
    first,ver=log[0]; fresh=cc&~ck; m=int(fresh.sum()); first,ver=first[:m],ver[:m]; again=[int(x[0][0]) for x in log[1:]]; K=int((~ck).sum()) if a>=.01 else int(round((~ck).sum()*a/.01)); free=np.where(~ck)[0]; low=float(z[h&~ck].min()) if (h&~ck).any() else None
    emit('certified',dict(drawn=first.astype('int32'),verdict=ver.astype('uint8'),again=again,stratum=K,need=299 if single else 199,rank=1 if single else 2,benign=int((~ver).sum()),lowest_alarm=low,t=clock()))
    emit('alarms',dict(alarm=(h&~cc).astype('uint8'),checked=cc.astype('uint8'),result=outcome(h,cc),budget=a,t=clock()))
    KEEP.update(z=z,ck=ck,att=att,a=a,T=T)
    # 7. other rules on the same window
    q=np.random.RandomState(6100+SEED).permutation(len(R)); half=len(R)//2; C={}
    if g is not None: C['supervised, threshold from older flows']=outcome(h0,no); C['supervised, random audit']=outcome(*audit(g,lambda i:att[i],a,np.random.RandomState([SEED,u,0,1]))); emit('compare',dict(rows=C,t=clock()))
    po=Pool(R[q[half:]],np.concatenate([R[q[:half]],U]),SEED).score_; C['novelty, threshold from older flows']=outcome(po[half:]>cq(po[:half],a),no); C['novelty, random audit']=outcome(*audit(s,lambda i:att[i],a,np.random.RandomState([SEED,u,0,2]))); emit('compare',dict(rows=C,t=clock(),done=True))
KEEP={}
def repeat(times,single,emit):
    """The random audit again and again on the same frozen ranking: this is the average that the bound of the paper speaks about."""
    z,ck,att,a,T=(KEEP[k] for k in('z','ck','att','a','T')); n=len(z); out=[]; bad=lambda i:att[i]
    for j in range(times):
        r=np.random.RandomState([SEED,7000+j,int(single)]); h,c=L.certify(z,ck,bad,a,r,confirm=True,**(dict(cap=500,nben=299,rank=1) if single else dict(cap=300+T if T!=100 else 400))); out.append((int((h&~c&~att).sum())/n,int((h&~c&att).sum())/max(1,int((~c&att).sum()))))
        if j%20==19 or j==times-1: emit('repeat',dict(false=np.array([x[0] for x in out],'float32'),found=np.array([x[1] for x in out],'float32'),budget=a,single=bool(single),done=j==times-1))
def inline(F,emit):
    """The immediate decision (rule5): supervised and density evidence, ranked against older verified flows. The density branch sees 50,000 of them, the other 50,000 calibrate.
    Afterwards the concurrent second look (code/confirm6.py): the pool of window, C_A and C_B against the reference, its evidence joined with the other two. Its guarantee needs verified flows of the same period; here they are older."""
    t0=time.time(); U=np.concatenate([F.B,F.A0])[:,F.col]; R=np.concatenate(F.R0)[:,F.col]; q=np.random.RandomState(6100+SEED).permutation(len(R)); f1,c1=R[q[:50000]],R[q[50000:]]; H=len(c1)//2; main=np.r_[np.zeros(len(F.B),bool),np.ones(len(F.A0),bool)]; r=np.random.RandomState(9000+SEED)
    k=KM(f1,SEED); kc,ku=k.score(c1),k.score(U); from sklearn.cluster import MiniBatchKMeans; m=MiniBatchKMeans(64,random_state=SEED,batch_size=8192,n_init=1).fit(k.tf.transform(f1).astype('float32')); G=lambda X:m.predict(k.tf.transform(X).astype('float32')); gc,gu=G(c1),G(U)
    c,s=F.score(c1),F.score(U); b2,l2=ev(kc[:H],kc[H:],r),ev(kc[:H],ku,r); b1,l1=ev(c[:H],c[H:],r),ev(c[:H],s,r); bL,lL=v5.local(c[:H],gc[:H],c[H:],gc[H:],b1,r),v5.local(c[:H],gc[:H],s,gu,l1,r); bs,ls=v5.sup(b1,bL),v5.sup(l1,lL); T={a:(v5.fuse(bs,b2,a),v5.fuse(ls,l2,a)) for a in(ALERT,BLOCK)}; tau={a:float(cq(T[a][0],a)) for a in T}; HT={a:T[a][1]>tau[a] for a in T}
    block=HT[ALERT]&HT[BLOCK]&(l1>=-np.log(BLOCK)); alert=HT[ALERT]&~block; out=block.astype('uint8')*2+alert.astype('uint8'); C=lambda m_:{'block':int((block&m_).sum()),'alert':int((alert&m_).sum()),'allow':int((~HT[ALERT]&m_).sum())}
    emit('inline',dict(decision=out,density=ku.astype('float32'),e1=ls.astype('float32'),e1_all=l1.astype('float32'),e2=l2.astype('float32'),group=gu.astype('int32'),group_size=[int((gc[:H]==j).sum()) for j in range(64)],fused_alert=T[ALERT][1].astype('float32'),fused_block=T[BLOCK][1].astype('float32'),tau_alert=tau[ALERT],tau_block=tau[BLOCK],weight_block=v5.weight(BLOCK),benign=C(~main),attack=C(main),t=round(time.time()-t0,2)))
    t0=time.time(); po=Pool(f1,np.concatenate([c1,U]),SEED).score_; pc,pu=po[:len(c1)],po[len(c1):]; b3,l3=ev(pc[:H],pc[H:],r),ev(pc[:H],pu,r); T3={a:(norm([bs,v5.weight(a)*b2,b3]),norm([ls,v5.weight(a)*l2,l3])) for a in(ALERT,BLOCK)}; t3=float(cq(T3[ALERT][0],ALERT)); h=T3[ALERT][1]>t3; b=bh(cp(T3[BLOCK][0],T3[BLOCK][1],r),.1); n=lambda h_:dict(found=int((h_&main).sum()),of=int(main.sum()),false=int((h_&~main).sum()),alarms=int(h_.sum()))
    emit('second',dict(score=pu.astype('float32'),e3=l3.astype('float32'),fused=T3[ALERT][1].astype('float32'),tau=t3,alarm=h.astype('uint8'),listed=b.astype('uint8'),budget=n(h),fdr=n(b),pool=len(c1)+len(U),reference=len(f1),t=round(time.time()-t0,2)))
