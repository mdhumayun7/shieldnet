"""Taken from code/models_v3.py of the study. One thread: browsers run WebAssembly Python on one core."""
import numpy as np, lightgbm as lgb
from sklearn.cluster import MiniBatchKMeans
from sklearn.preprocessing import QuantileTransformer, StandardScaler
from common import slog
NJ=1
LGBKW=dict(n_estimators=300,num_leaves=63,learning_rate=0.05,class_weight='balanced',min_sum_hessian_in_leaf=1e-2)
def bt(fn,n,bs=200000): return np.concatenate([np.asarray(fn(slice(a,a+bs)),dtype='float64') for a in range(0,n,bs)]) if n else np.zeros(0)
class KM:
    def __init__(s,Xb,seed,K=1024,space='quantile'):
        s.pre=(lambda a:a) if space=='quantile' else slog
        s.tf=(QuantileTransformer(n_quantiles=200,subsample=200000,random_state=seed) if space=='quantile' else StandardScaler()).fit(s.pre(Xb[:200000]))
        s.km=MiniBatchKMeans(K,random_state=seed,batch_size=8192,n_init=1).fit(s.tf.transform(s.pre(Xb)))
    def score(s,X): return bt(lambda k:s.km.transform(s.tf.transform(s.pre(X[k]))).min(1),len(X),100000)
