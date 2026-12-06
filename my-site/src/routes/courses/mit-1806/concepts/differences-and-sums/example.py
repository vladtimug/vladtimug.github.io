import numpy as np

x = np.array([3, 5, 4])           # positions: try changing these
n = len(x)

A = np.eye(n) - np.eye(n, k=-1)   # difference matrix: 1 on the diagonal, -1 just below it
b = A @ x
print("steps (A @ x)         =", b)
print("steps (np.diff)       =", np.diff(x, prepend=0))

A_inv = np.linalg.inv(A)          # sum matrix: ones on and below the diagonal
print("sum matrix A^-1:")
print(A_inv)
print("positions (A^-1 @ b)  =", A_inv @ b)
print("positions (np.cumsum) =", np.cumsum(b))

# The limit: adding up b * h approaches the integral of b(t)
h = 0.001
t = np.arange(0, 3 + h, h)
print("integral of 2t from 0 to 3 ~", (np.cumsum(2 * t) * h)[-1])  # exact answer: 9
