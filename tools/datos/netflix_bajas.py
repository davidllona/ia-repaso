"""Genera datos/netflix_bajas.csv: 400 clientes inventados de una plataforma tipo Netflix,
exportados «tal cual llegan»: con huecos (edad y plan vacíos) y tres edades imposibles (999).
Se usa en el cuaderno del Curso 1 · Módulo 1 (¿quién va a cancelar?). Siempre sale igual (semilla 11)."""
import numpy as np, pandas as pd
rng = np.random.default_rng(11)
n = 400
edad = rng.integers(18, 71, n).astype(float)
plan = rng.choice(["Básico", "Estándar", "Premium"], n, p=[0.40, 0.40, 0.20]).astype(object)
dias_sin = np.clip(rng.exponential(13, n).round(), 0, 60).astype(int)
horas = np.clip(rng.normal(28, 12, n) - 0.35 * dias_sin, 0, None).round(1)
llamadas = rng.poisson(0.7, n)
z = -4.2 + 0.2 * dias_sin + 1.0 * llamadas - 0.03 * horas + 0.8 * (plan == "Básico") + rng.normal(0, 0.5, n)
cancela = (rng.random(n) < 1 / (1 + np.exp(-z))).astype(int)
# lo que pasa en la vida real: huecos y errores al teclear
edad[rng.choice(n, 18, replace=False)] = np.nan
edad[rng.choice(np.where(~np.isnan(edad))[0], 3, replace=False)] = 999
plan[rng.choice(n, 12, replace=False)] = None
df = pd.DataFrame({"edad": edad, "plan": plan, "horas_mes": horas, "dias_sin_entrar": dias_sin,
                   "llamadas_soporte": llamadas, "cancela": cancela})
df.to_csv("datos/netflix_bajas.csv", index=False)
print(df.head(), df.shape, df.cancela.mean(), df.isna().sum(), sep="\n")
