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
    # Symbolically verify ConicLab line-conic elimination, triangle area, and central-chord slope product.
    a, b, p = sp.symbols("a b p", positive=True)
    x_var, k_var, m_var = sp.symbols("x_var k_var m_var", real=True)
    # Ellipse
    expr_e = sp.expand(b**2 * x_var**2 + a**2 * (k_var * x_var + m_var) ** 2 - a**2 * b**2)
    Ae, Be, Ce = sp.Poly(expr_e, x_var).all_coeffs()
    assert sp.simplify(Ae - (b**2 + a**2 * k_var**2)) == 0
    assert sp.simplify(Be - (2 * a**2 * k_var * m_var)) == 0
    assert sp.simplify(Ce - (a**2 * (m_var**2 - b**2))) == 0
    # Hyperbola
    expr_h = sp.expand(b**2 * x_var**2 - a**2 * (k_var * x_var + m_var) ** 2 - a**2 * b**2)
    Ah, Bh, Ch = sp.Poly(expr_h, x_var).all_coeffs()
    assert sp.simplify(Ah - (b**2 - a**2 * k_var**2)) == 0
    assert sp.simplify(Bh - (-2 * a**2 * k_var * m_var)) == 0
    assert sp.simplify(Ch - (-a**2 * (m_var**2 + b**2))) == 0
    # Parabola y^2 = 2px
    expr_p = sp.expand((k_var * x_var + m_var) ** 2 - 2 * p * x_var)
    Ap, Bp, Cp = sp.Poly(expr_p, x_var).all_coeffs()
    assert sp.simplify(Ap - k_var**2) == 0
    assert sp.simplify(Bp - (2 * k_var * m_var - 2 * p)) == 0
    assert sp.simplify(Cp - m_var**2) == 0
    # Triangle area cancellation
    dx = sp.symbols("dx", positive=True)
    chord = sp.sqrt(1 + k_var**2) * dx
    dist = sp.Abs(m_var) / sp.sqrt(1 + k_var**2)
    area = sp.simplify(sp.Rational(1, 2) * chord * dist)
    assert sp.simplify(area - sp.Rational(1, 2) * sp.Abs(m_var) * dx) == 0
    # Central chord slope product: A=(x0,y0), B=(-x0,-y0), P=(x1,y1) on x^2/a^2 + y^2/b^2 = 1
    x0, x1, y0, y1 = sp.symbols("x0 x1 y0 y1", real=True)
    k_pa = (y1 - y0) / (x1 - x0)
    k_pb = (y1 + y0) / (x1 + x0)
    num_sub = sp.expand((y1 - y0) * (y1 + y0)).subs({y1**2: b**2 * (1 - x1**2 / a**2), y0**2: b**2 * (1 - x0**2 / a**2)})
    den = sp.expand((x1 - x0) * (x1 + x0))
    prod_sub = sp.simplify(num_sub / den)
    assert sp.simplify(prod_sub - (-b**2 / a**2)) == 0
    return "OK ConicLab symbolic formulas (ellipse/hyperbola/parabola, S_OAB, k_PA*k_PB=-b^2/a^2)"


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
