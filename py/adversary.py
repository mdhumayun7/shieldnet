"""An attacker who knows the rule, the features and the older verified traffic, but not the random draws (v9). Everything acts on the flow features before any score is computed.
mimic    the attack flows are made to look like benign traffic. The attacker can add (padding, extra delay, longer flows) but not take away: every flow moves the fraction lam of the way up to the nearest of 2,000 older benign flows; derived features are recomputed.
decoys   further flows are placed in the window. noise: benign flows with every column shuffled and stretched, which any novelty score ranks high; twin: copies of the attack flows. The verdict on a decoy is either benign (then an alarm on it is a false alarm) or attack.
few      only m attack flows per window.
poison   the attacker hid a share of attack flows in the older verified traffic."""
import numpy as np; from common import slog
def nearest(A,B,r,n=2000):
    from scipy.spatial import cKDTree
    B=B[r.permutation(len(B))[:n]]; Z=slog(np.concatenate([A,B])).astype(float); Z=(Z-Z.mean(0))/(Z.std(0)+1e-6); return B[cKDTree(Z[len(A):]).query(Z[:len(A)])[1]]
def mimic(A,B,lam,fe,src,r):
    """A: attack flows, B: older benign flows (all features fe)."""
    A=A.astype(float).copy(); T=nearest(A,B,r).astype(float); fe=list(fe or []); up=lambda k:A[:,fe.index(k)]+lam*np.maximum(T[:,fe.index(k)]-A[:,fe.index(k)],0); g=lambda k:A[:,fe.index(k)]
    def put(k,v): A[:,fe.index(k)]=v
    if src=='apex':
        for k in('duration','bytes','packets'): put(k,np.rint(up(k)) if k!='duration' else up(k))
        put('bytes',np.maximum(g('bytes'),40*g('packets'))); d=g('duration')
        put('bytes_per_packet',g('bytes')/np.maximum(g('packets'),1)); put('packets_per_s',np.where(d>0,g('packets')/np.maximum(d,1e-6),0)); put('bytes_per_s',np.where(d>0,g('bytes')/np.maximum(d,1e-6),0))
    elif src in('cc25','miner'):
        n=np.maximum(g('payload_packets'),1); S=g('len_mean')*n; Q=(g('len_sd')**2+g('len_mean')**2)*n; add=np.zeros(len(A)); mx=g('len_max').copy()
        for j in range(1,9):
            o=g(f'len_{j}').copy(); t=np.abs(T[:,fe.index(f'len_{j}')]); w=np.where(o>0,np.minimum(np.rint(o+lam*np.maximum(t-o,0)),1460),o); w=np.where(o>0,np.maximum(w,o),o); put(f'len_{j}',w); i=w-o; add+=i; S+=i; Q+=w**2-o**2; mx=np.maximum(mx,np.abs(w))
        put('len_mean',S/n); put('len_max',mx); put('len_sd',np.sqrt(np.maximum(Q/n-(S/n)**2,0))); put('bytes',g('bytes')+add); put('bytes_per_packet',g('bytes')/np.maximum(g('packets'),1))
        if src=='miner': put('bytes_fwd',g('bytes_fwd')+add); put('duration',up('duration')); d=g('duration'); put('packets_per_s',np.where(d>0,g('packets')/np.maximum(d,1e-6),0))
    else: A=np.where(A>=0,A+lam*np.maximum(T-A,0),A)          # development data: every feature is raised
    return A.astype('float32')
def noise(B,m,r):
    X=B[r.randint(0,len(B),m)].copy()
    for j in range(X.shape[1]): X[:,j]=X[r.permutation(m),j]*np.where(r.rand(m)<.5,10**r.uniform(0,1.5,m),1)
    return X.astype('float32')
