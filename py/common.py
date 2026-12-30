"""Taken from code/common.py of the study."""
import numpy as np
def slog(X): return np.sign(X)*np.log1p(np.abs(X))
