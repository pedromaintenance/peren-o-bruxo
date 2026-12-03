"""DG-01: executar somente o bloco real de geração de Encantamento, sem PDFs."""
import ast
from pathlib import Path

p = Path(__file__).resolve().parents[1] / "ferramentas" / "build_data.py"
source = p.read_text(encoding="utf-8")
tree = ast.parse(source, filename=str(p))
blocks = [
    node for node in ast.walk(tree)
    if isinstance(node, ast.If)
    and ast.unparse(node.test) == "lvl < 5 and len(MAGIC) % 2 == 0"
]
assert len(blocks) == 1, "Bloco de Encantamento não encontrado de forma única"
code = compile(ast.Module(body=[blocks[0]], type_ignores=[]), str(p), "exec")
for lvl in (2, 3, 4, 5):
    for n in (1, 2):
        captured = []
        env = dict(lvl=lvl, MAGIC=[None] * n, name="TESTE", id="dmg-teste",
                   rec=lambda *args: captured.append(args))
        exec(code, env)
        if lvl >= 5 or n % 2:
            assert captured == [], (lvl, n, captured)
            continue
        assert len(captured) == 1
        expected = {"mat-cristal-de-alma-menor": 1, "mat-po-de-gema": lvl,
                    "mat-tinta-runica": 1}
        if lvl >= 4:
            expected = {"mat-cristal-de-alma-maior": 1, **expected}
        assert captured[0] == ("Forjar Teste", "encantamento", "encantamento",
                               lvl * 16, expected, "dmg-teste"), captured
        assert all(q > 0 for q in captured[0][4].values())
print("DG-01: AST válido e 8 cenários do bloco real do gerador OK")
