"""Core decision rule, shared by every v4 analysis: smoothed conformal p-values, evidence-norm fusion, recalibrated thresholds."""
import numpy as np
A,B,R=.01,.001,1.5     # alarm budget, block budget, evidence-norm order (chosen on the Original release only; see analysis_plan.md)
def cp(cal,s,r):
    c=np.sort(cal); n=len(c); hi=n-np.searchsorted(c,s,'right'); ge=n-np.searchsorted(c,s,'left'); return (hi+r.rand(len(s))*(ge-hi+1))/(n+1)
def cq(t,a): n=len(t); return np.sort(t)[min(int(np.ceil((n+1)*(1-a)))-1,n-1)]
def ev(cal,s,r): return -np.log(cp(cal,s,r))
def norm(L,q=R):       # q=1 Fisher, q=inf minimum p-value (CoFIDS), 1<q<inf in between
    m=np.max(L,0)
    if np.isinf(q): return m
    d=np.where(m>0,m,1.); return m*np.sum([(l/d)**q for l in L],0)**(1/q)
