import json
from pathlib import Path
import sympy as sp

CARDS_PATH = Path("content/knowledge/math/conics/cards.json")


def verify_card(card):
    chk = card.get("example", {}).get("check")
    if not chk:
        return None
    kind = chk["kind"]
    p = chk["params"]
    expected = sp.Float(chk["expected"])

    if kind == "ellipse_b":
        actual = sp.sqrt(sp.Integer(p["a"]) ** 2 - sp.Integer(p["c"]) ** 2)
    elif kind == "ellipse_pf2":
        actual = sp.Rational(p["twoA"]) - sp.Rational(p["pf1"])
    elif kind == "ellipse_b2_from_ce":
        a = sp.Rational(p["c"]) / sp.Rational(str(p["e"]))
        actual = a**2 - sp.Rational(p["c"]) ** 2
    elif kind == "ellipse_a2_from_point":
        b2 = sp.Rational(p["b"]) ** 2
        y_term = sp.Rational(p["py"]) ** 2 / b2
        actual = sp.Rational(p["px"]) ** 2 / (1 - y_term)
    elif kind == "ellipse_corner":
        e2 = sp.Rational(p["e2_num"], p["e2_den"])
        ratio_b2_a2 = 1 - e2
        actual = sp.Rational(p["dist2"]) / (1 + ratio_b2_a2)
    elif kind == "hyper_e2":
        actual = 1 + sp.Rational(p["ratio2"])
    elif kind == "hyper_std_ratio":
        a2 = sp.Rational(1, p["m"])
        b2 = sp.Rational(1, p["n"])
        actual = b2 / a2
    elif kind == "parabola_focus":
        actual = sp.Rational(p["twoP"]) / 4
    elif kind == "ellipse_line_m2":
        a2, b2, k = sp.Rational(p["a2"]), sp.Rational(p["b2"]), sp.Rational(p["k"])
        x, m = sp.symbols("x m")
        expr = sp.expand(b2 * x**2 + a2 * (k * x + m) ** 2 - a2 * b2)
        poly = sp.Poly(expr, x)
        A, B, C = poly.all_coeffs()
        disc = sp.simplify(B**2 - 4 * A * C)
        sols = [abs(s) for s in sp.solve(disc, m)]
        actual = max(s**2 for s in sols)
    elif kind == "vieta_chord":
        k, s, prod = sp.Rational(p["k"]), sp.Rational(p["sum"]), sp.Rational(p["prod"])
        actual = sp.sqrt(1 + k**2) * sp.sqrt(s**2 - 4 * prod)
    elif kind == "slope_prod":
        actual = -sp.Rational(p["b2"]) / sp.Rational(p["a2"])
    else:
        raise ValueError(f"Unknown check kind: {kind}")

    diff = abs(float(sp.N(actual - expected)))
    if diff > 1e-6:
        raise AssertionError(f"[{card['id']}] {kind}: actual={sp.N(actual)} expected={expected} diff={diff}")
    return f"OK {card['id']} ({kind}) = {round(float(sp.N(actual)), 6)}"


def verify_coniclab_formulas():
    # Symbolically verify ConicLab line-ellipse elimination and triangle area simplification.
    x, k, m, a, b = sp.symbols("x k m a b", positive=True)
    x_var, k_var, m_var = sp.symbols("x_var k_var m_var", real=True)
    expr = sp.expand(b**2 * x_var**2 + a**2 * (k_var * x_var + m_var) ** 2 - a**2 * b**2)
    A, B, C = sp.Poly(expr, x_var).all_coeffs()
    assert sp.simplify(A - (b**2 + a**2 * k_var**2)) == 0
    assert sp.simplify(B - (2 * a**2 * k_var * m_var)) == 0
    assert sp.simplify(C - (a**2 * (m_var**2 - b**2))) == 0
    dx = sp.symbols("dx", positive=True)
    chord = sp.sqrt(1 + k_var**2) * dx
    dist = sp.Abs(m_var) / sp.sqrt(1 + k_var**2)
    area = sp.simplify(sp.Rational(1, 2) * chord * dist)
    assert sp.simplify(area - sp.Rational(1, 2) * sp.Abs(m_var) * dx) == 0
    return "OK ConicLab symbolic formulas (A, B, C, S_OAB)"


def main():
    cards = json.loads(CARDS_PATH.read_text(encoding="utf-8"))
    results = []
    for card in cards:
        res = verify_card(card)
        if res:
            results.append(res)
    results.append(verify_coniclab_formulas())
    for line in results:
        print(line)
    print(f"Verified {len(results)} checks successfully.")


if __name__ == "__main__":
    main()
