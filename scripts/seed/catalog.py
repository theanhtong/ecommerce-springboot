"""Generate the demo catalog SQL: scripts/seed-catalog.sql (products have no images).

Run from the repo root:  python scripts/seed/catalog.py
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SQL_OUT = ROOT / "scripts" / "seed-catalog.sql"

COLORS = {
    "Trắng": "trang",
    "Đen": "den",
    "Xám": "xam",
    "Xanh navy": "navy",
    "Xanh": "xanh",
    "Xanh nhạt": "xanh-nhat",
    "Rêu": "reu",
    "Be": "be",
    "Kem": "kem",
    "Nâu": "nau",
    "Đỏ": "do",
    "Hồng": "hong",
}

CATEGORIES = [
    ("ao-thun", "Áo Thun"),
    ("ao-polo", "Áo Polo"),
    ("ao-so-mi", "Áo Sơ Mi"),
    ("ao-khoac", "Áo Khoác"),
    ("quan-jean", "Quần Jean"),
    ("quan-kaki", "Quần Kaki"),
    ("quan-short", "Quần Short"),
    ("vay-dam", "Váy & Đầm"),
]

LETTER = ["S", "M", "L", "XL"]
WAIST = ["28", "29", "30", "31", "32"]

# stock: default quantity per model; overrides keyed by (color, size) -> qty
PRODUCTS = [
    dict(slug="ao-thun-basic-cotton", sku="ATB", name="Áo Thun Basic Cotton", cat="ao-thun", gender="UNISEX",
         price=149000, colors=["Trắng", "Đen", "Xám", "Xanh navy"], sizes=LETTER, stock=25,
         over={("Đen", "XL"): 0, ("Xám", "S"): 2},
         desc="Cotton 100% định lượng 220gsm, form regular dễ mặc. Cổ bo dày, giữ form sau nhiều lần giặt."),
    dict(slug="ao-thun-oversize-graphic", sku="ATO", name="Áo Thun Oversize Graphic", cat="ao-thun", gender="UNISEX",
         price=219000, colors=["Kem", "Đen"], sizes=["M", "L", "XL"], stock=12,
         over={("Kem", "M"): 1},
         desc="Form rộng vai rơi, in lụa mặt sau. Vải cotton compact mềm, ít xù."),
    dict(slug="ao-polo-pique", sku="APP", name="Áo Polo Piqué", cat="ao-polo", gender="MEN",
         price=289000, colors=["Trắng", "Xanh navy", "Rêu"], sizes=LETTER, stock=15,
         over={("Rêu", "S"): 0, ("Rêu", "M"): 3},
         desc="Vải cá sấu piqué thoáng khí, cổ dệt bo viền. Phù hợp đi làm lẫn đi chơi."),
    dict(slug="ao-so-mi-oxford", sku="SMO", name="Áo Sơ Mi Oxford", cat="ao-so-mi", gender="MEN",
         price=359000, colors=["Trắng", "Xanh nhạt"], sizes=LETTER, stock=10,
         over={("Xanh nhạt", "XL"): 0},
         desc="Vải oxford dày dặn, cổ button-down. Mặc sơ vin hoặc thả đều đẹp."),
    dict(slug="ao-so-mi-lua-nu", sku="SML", name="Áo Sơ Mi Lụa Nữ", cat="ao-so-mi", gender="WOMEN",
         price=329000, colors=["Kem", "Hồng"], sizes=["S", "M", "L"], stock=8,
         desc="Lụa mờ rủ nhẹ, không nhăn. Tay dài có thể xắn, hợp môi trường công sở."),
    dict(slug="ao-hoodie-ni-bong", sku="AHN", name="Áo Hoodie Nỉ Bông", cat="ao-khoac", gender="UNISEX",
         price=449000, colors=["Xám", "Đen", "Be"], sizes=LETTER, stock=10,
         over={("Be", "L"): 2, ("Be", "XL"): 1},
         desc="Nỉ bông 2 lớp ấm áp, mũ trùm có dây rút, túi kangaroo phía trước."),
    dict(slug="ao-khoac-bomber", sku="AKB", name="Áo Khoác Bomber", cat="ao-khoac", gender="MEN",
         price=590000, colors=["Đen", "Rêu"], sizes=["M", "L", "XL"], stock=6,
         desc="Vải dù chống gió nhẹ, lót trong mềm, bo len ở cổ tay và gấu áo."),
    dict(slug="quan-jean-slim", sku="QJS", name="Quần Jean Slim", cat="quan-jean", gender="MEN",
         price=459000, colors=["Xanh", "Đen"], sizes=WAIST, stock=8,
         over={("Đen", "28"): 0, ("Xanh", "32"): 1},
         desc="Denim co giãn 2 chiều, form slim ôm vừa, không bó. Wash màu tự nhiên."),
    dict(slug="quan-jean-ong-rong-nu", sku="QJR", name="Quần Jean Ống Rộng Nữ", cat="quan-jean", gender="WOMEN",
         price=429000, colors=["Xanh nhạt", "Xanh"], sizes=["26", "27", "28", "29"], stock=7,
         desc="Lưng cao tôn dáng, ống suông rộng. Denim cotton dày, đứng form."),
    dict(slug="quan-kaki-chinos", sku="QKC", name="Quần Kaki Chinos", cat="quan-kaki", gender="MEN",
         price=389000, colors=["Be", "Xanh navy", "Nâu"], sizes=WAIST, stock=9,
         desc="Kaki cotton pha spandex, đứng dáng mà vẫn thoải mái. Hợp cả đi làm và cuối tuần."),
    dict(slug="quan-short-kaki", sku="QSK", name="Quần Short Kaki", cat="quan-short", gender="UNISEX",
         price=249000, colors=["Be", "Đen"], sizes=["S", "M", "L"], stock=0,
         desc="Short kaki dài trên gối, lưng có đai chun phía sau. Tạm hết hàng toàn bộ."),
    dict(slug="vay-midi-xep-ly", sku="VMX", name="Váy Midi Xếp Ly", cat="vay-dam", gender="WOMEN",
         price=369000, colors=["Đen", "Be"], sizes=["S", "M", "L"], stock=6,
         over={("Be", "S"): 2},
         desc="Chân váy midi xếp ly đều, lưng chun ẩn. Dáng xoè nhẹ khi di chuyển."),
    dict(slug="dam-suong-linen", sku="DSL", name="Đầm Suông Linen", cat="vay-dam", gender="WOMEN",
         price=489000, colors=["Kem", "Đỏ"], sizes=["S", "M", "L"], stock=5,
         desc="Linen pha thoáng mát, dáng suông che khuyết điểm, có túi hai bên."),
    dict(slug="ao-thun-ke-soc-ngung-ban", sku="AKS", name="Áo Thun Kẻ Sọc (ngừng bán)", cat="ao-thun", gender="UNISEX",
         price=179000, colors=["Trắng"], sizes=["M", "L"], stock=4, status="INACTIVE",
         desc="Sản phẩm đã ẩn khỏi cửa hàng, dùng để kiểm tra trang quản trị."),
]

def q(value) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, int):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def main() -> None:
    lines = [
        "BEGIN;",
        "DO $$ BEGIN IF EXISTS (SELECT 1 FROM order_items) THEN RAISE EXCEPTION 'Orders reference the current catalog; delete orders first or skip this seed'; END IF; END $$;",
        "DELETE FROM stock_movements;",
        "DELETE FROM items;",
        "DELETE FROM categories;",
    ]
    for i, (slug, name) in enumerate(CATEGORIES):
        lines.append(f"INSERT INTO categories (name, slug, sort_order) VALUES ({q(name)}, {q(slug)}, {i});")

    for p in PRODUCTS:
        status = p.get("status", "ACTIVE")
        lines.append(
            "INSERT INTO items (category_id, name, slug, description, gender, status) "
            f"SELECT id, {q(p['name'])}, {q(p['slug'])}, {q(p['desc'])}, {q(p['gender'])}, {q(status)} FROM categories WHERE slug = {q(p['cat'])};"
        )
        order = 0
        for color in p["colors"]:
            code = COLORS[color]
            for size in p["sizes"]:
                sku = f"{p['sku']}-{code.upper()}-{size}"
                qty = p.get("over", {}).get((color, size), p["stock"])
                lines.append(
                    "INSERT INTO item_models (item_id, sku, color, size, price, sort_order) "
                    f"SELECT id, {q(sku)}, {q(color)}, {q(size)}, {p['price']}, {order} FROM items WHERE slug = {q(p['slug'])};"
                )
                lines.append(f"INSERT INTO inventories (model_id, quantity) SELECT id, {qty} FROM item_models WHERE sku = {q(sku)};")
                if qty > 0:
                    lines.append(
                        f"INSERT INTO stock_movements (model_id, change, reason) SELECT id, {qty}, 'ADMIN_ADJUST' FROM item_models WHERE sku = {q(sku)};"
                    )
                order += 1
    lines.append("COMMIT;")
    SQL_OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"{len(PRODUCTS)} products, SQL -> {SQL_OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
