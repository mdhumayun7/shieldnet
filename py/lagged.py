"""Second look when the verified-benign flows are older than the window (v6, lagged null).
The pool classifier separates the current window from the verified blocks before it. How far ordinary benign traffic drifts from one block to the next is measured in the same way on the verified past:
each verified block was once compared with the blocks before it. The threshold is the largest of the conformal quantiles of the last K such comparisons."""
import sys,os,time; sys.path.insert(0,'code'); import numpy as np,lightgbm as lgb
from second import KW; from models_v3 import NJ; from fusion import cq
K=5
def novelty(blocks,U,seed):
    """Cross-fitted score of the flows U against earlier verified blocks (which get the same total weight as the half of U used for training)."""
    ref=np.concatenate(blocks); n=len(U); pm=np.random.RandomState(7000+seed).permutation(n); fo=np.empty(n,int); fo[pm]=np.arange(n)%2; s=np.empty(n)
    for a in(0,1):
        i=pm[fo[pm]!=a]; m=lgb.LGBMClassifier(**KW,n_jobs=NJ,random_state=seed).fit(np.concatenate([ref,U[i]]),np.r_[np.zeros(len(ref)),np.ones(len(i))],sample_weight=np.r_[np.full(len(ref),len(i)/len(ref)),np.ones(len(i))]); s[fo==a]=m.predict_proba(U[fo==a],raw_score=True)
    return s
def threshold(nulls,g): return max(cq(z,g) for z in nulls[-K:])
