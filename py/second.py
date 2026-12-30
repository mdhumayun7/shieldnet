"""Second look (v6): evidence learned from the unlabelled traffic itself.
At the end of a window the verified-benign calibration flows and the unlabelled window are pooled. A classifier learns to tell other verified-benign flows (the reference) from this pool; whatever is new in the
window is the only thing it can learn. Its output becomes a third evidence. No attack label and no knowledge of which pool flows are calibration flows enters, so benign window flows and calibration flows stay exchangeable.
The construction is the one of AdaDetect (Marandon et al., Annals of Statistics 2024); here it is cross-fitted, so the two half-pool scorers can also be used on the next window."""
import numpy as np, lightgbm as lgb
from models_v3 import bt,NJ
KW=dict(n_estimators=100,num_leaves=31,learning_rate=.1,min_child_samples=20,verbose=-1)
class Pool:
    def __init__(s,ref,U,seed,**kw):
        """ref: verified-benign reference flows; U: calibration flows and unlabelled window, stacked."""
        n=len(U); r=np.random.RandomState(7000+seed); pm=r.permutation(n); fo=np.empty(n,int); fo[pm]=np.arange(n)%2; s.score_=np.empty(n); s.m=[]      # rows are shuffled first, so the order of the pool cannot matter
        for a in(0,1):
            i=pm[fo[pm]!=a]; j=np.where(fo==a)[0]; m=lgb.LGBMClassifier(**{**KW,**kw},n_jobs=NJ,random_state=seed).fit(np.concatenate([ref,U[i]]),np.r_[np.zeros(len(ref)),np.ones(len(i))]); s.m.append(m); s.score_[j]=m.predict_proba(U[j],raw_score=True)
        s.fold=fo
    def new(s,X,seed):
        """Scores for flows of a later window: each goes to one of the two scorers at random, as the calibration flows did."""
        f=np.random.RandomState(7500+seed).randint(0,2,len(X)); o=np.empty(len(X))
        for a in(0,1): o[f==a]=s.m[a].predict_proba(X[f==a],raw_score=True)
        return o
def bh(p,q):
    """Benjamini-Hochberg: mask of alarms with false discovery rate at most q."""
    n=len(p); o=np.sort(p); k=np.where(o<=q*np.arange(1,n+1)/n)[0]; return p<=o[k[-1]] if len(k) else np.zeros(n,bool)
