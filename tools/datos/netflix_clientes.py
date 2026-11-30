"""Genera datos/netflix_clientes.csv: 500 clientes inventados de una plataforma tipo Netflix.
Se usa en los cuadernos del Curso 1 (regresión y clasificación). Siempre sale igual (semilla 7)."""
import numpy as np, pandas as pd
rng = np.random.default_rng(7)
n = 500
edad = rng.integers(18, 71, n)
perfiles = rng.integers(1, 6, n)
plan = rng.choice(["Básico", "Estándar", "Premium"], n, p=[0.35, 0.45, 0.20])
precio = pd.Series(plan).map({"Básico": 6.99, "Estándar": 12.99, "Premium": 17.99}).to_numpy()
meses = np.clip(rng.gamma(2.0, 12, n).round(), 1, 72).astype(int)
dias = np.clip(rng.normal(14, 6, n).round() - (edad - 40) * 0.08, 1, 30).astype(int)
horas = np.clip(4 + 1.6 * dias + 2.2 * perfiles - 0.12 * (edad - 40) + rng.normal(0, 5, n), 0.5, None).round(1)
llamadas = rng.poisson(0.8, n)
z = (1.2 - 0.06 * meses - 0.09 * horas + 0.9 * llamadas + 0.10 * (precio - 12) + rng.normal(0, 0.6, n))
cancela = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)
df = pd.DataFrame({"edad": edad, "perfiles": perfiles, "plan": plan, "precio": precio,
                   "meses_suscrito": meses, "dias_activos": dias, "horas_mes": horas,
                   "llamadas_soporte": llamadas, "cancela": cancela})
df.to_csv("datos/netflix_clientes.csv", index=False)
print(df.head(), df.shape, df.cancela.mean(), sep="\n")
