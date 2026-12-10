"""Generate the full demo dataset: scripts/seed-demo.sql plus product photos in uploads/images/seed/.

Run from the repo root:  python scripts/seed/demo.py
Then load it:            Get-Content scripts/seed-demo.sql -Raw | docker exec -i ecommerce-postgres psql -U ecommerce -d ecommerce

The SQL wipes every table except flyway_schema_history. Photos come from Unsplash (Unsplash License,
free to use) and are only downloaded when missing. Output is deterministic for a given run date.
"""

import random
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SQL_OUT = ROOT / "scripts" / "seed-demo.sql"
SOURCES_OUT = ROOT / "scripts" / "seed" / "IMAGE-SOURCES.md"
IMAGE_DIR = ROOT / "uploads" / "images" / "seed"
IMAGE_URL = "/uploads/images/seed"
UNSPLASH = "https://images.unsplash.com/photo-{id}?w=900&h=1200&fit=crop&crop=entropy&q=72&fm=jpg"

TZ = timezone(timedelta(hours=7))
NOW = datetime.now(TZ).replace(second=0, microsecond=0)
DAYS = 90
rng = random.Random(20261210)

ADMIN_HASH = "{bcrypt}$2a$10$nj.PTIKj5sNe.3mYyq.PgOzCSsD53dqJCA6SWozquKl.Pxg09arxe"
CUSTOMER_HASH = "{bcrypt}$2a$10$je/7Y5WT/4jD0k/mVspcYefVxPeC6OkeX5SSaelsGJDKE.IrJ3zLW"

HEX = {
    "Trắng": "#f5f5f2", "Đen": "#1c1c1c", "Xám": "#8d8f93", "Xanh navy": "#1f2a44", "Xanh": "#3b6ea5",
    "Xanh nhạt": "#a9c4e0", "Rêu": "#5b6340", "Be": "#d8c3a0", "Kem": "#efe6d2", "Nâu": "#6b4a32",
    "Đỏ": "#a8322d", "Hồng": "#e8b4b8",
}
SLUG = {
    "Trắng": "TRANG", "Đen": "DEN", "Xám": "XAM", "Xanh navy": "NAVY", "Xanh": "XANH", "Xanh nhạt": "XNHAT",
    "Rêu": "REU", "Be": "BE", "Kem": "KEM", "Nâu": "NAU", "Đỏ": "DO", "Hồng": "HONG",
}

CATEGORIES = [
    ("ao-thun", "Áo Thun"), ("ao-polo", "Áo Polo"), ("ao-so-mi", "Áo Sơ Mi"), ("ao-khoac", "Áo Khoác"),
    ("quan-jean", "Quần Jean"), ("quan-kaki", "Quần Kaki"), ("quan-short", "Quần Short"), ("vay-dam", "Váy & Đầm"),
]
LETTER = ["S", "M", "L", "XL"]
WAIST = ["29", "30", "31", "32"]

# images: color -> Unsplash photo ids (first one becomes the thumbnail). Colors without photos show the placeholder.
# stock: units left at the end; over: (color, size) -> units left. popularity weights how often it gets ordered.
PRODUCTS = [
    dict(slug="ao-thun-basic-cotton", sku="ATB", name="Áo Thun Basic Cotton", cat="ao-thun", gender="UNISEX", price=149000,
         colors=["Trắng", "Đen", "Xám", "Xanh navy"], sizes=LETTER, stock=30, over={("Đen", "XL"): 0, ("Xám", "S"): 2}, pop=10,
         images={"Trắng": ["1581655353564-df123a1eb820", "1521572163474-6864f9cf17ab"], "Đen": ["1583743814966-8936f5b7be1a", "1726140872004-850c80900ae3"],
                 "Xám": ["1564584217132-2271feaeb3c5", "1586363090844-099253d6a1cb"], "Xanh navy": ["1621951753015-740c699ab970", "1621951767587-b24334f11c65"]},
         desc="Cotton 100% định lượng 220gsm, form regular dễ mặc. Cổ bo dày, giữ form sau nhiều lần giặt."),
    dict(slug="ao-thun-oversize-graphic", sku="ATO", name="Áo Thun Oversize Graphic", cat="ao-thun", gender="UNISEX", price=219000,
         colors=["Kem", "Đen"], sizes=["M", "L", "XL"], stock=14, over={("Kem", "M"): 1}, pop=6,
         images={"Kem": ["1627225793904-a2f900a6e4cf", "1661110546797-d86cc72a2765"], "Đen": ["1623256786459-8ae5e1a31c77"]},
         desc="Form rộng vai rơi, in lụa mặt sau. Vải cotton compact mềm, ít xù."),
    dict(slug="ao-thun-co-tim-nu", sku="ATN", name="Áo Thun Cổ Tim Nữ", cat="ao-thun", gender="WOMEN", price=159000,
         colors=["Hồng", "Trắng"], sizes=["S", "M", "L"], stock=18, pop=5,
         images={"Hồng": ["1529635457390-aa69ba54d77d", "1695757002354-8bca71d087c7"]},
         desc="Cotton pha spandex co giãn nhẹ, cổ tim thanh lịch, ôm vừa người."),
    dict(slug="ao-thun-ke-soc", sku="ATS", name="Áo Thun Kẻ Sọc", cat="ao-thun", gender="UNISEX", price=179000,
         colors=["Trắng"], sizes=["M", "L"], stock=4, pop=2, status="INACTIVE",
         images={"Trắng": ["1624124959348-86710fef6630"]},
         desc="Kẻ sọc ngang kiểu Breton. Mẫu đã ngừng bán."),
    dict(slug="ao-polo-pique", sku="APP", name="Áo Polo Piqué", cat="ao-polo", gender="MEN", price=289000,
         colors=["Trắng", "Xanh navy", "Rêu"], sizes=LETTER, stock=16, over={("Rêu", "S"): 0, ("Rêu", "M"): 3}, pop=7,
         images={"Trắng": ["1671438118097-479e63198629", "1720514496161-914011a9ee02"], "Xanh navy": ["1625910513399-c9fcba54338c"],
                 "Rêu": ["1760637627195-6c513252431b", "1545273072-c541efad6ba6"]},
         desc="Vải cá sấu piqué thoáng khí, cổ dệt bo viền. Phù hợp đi làm lẫn đi chơi."),
    dict(slug="ao-polo-det-kim", sku="APK", name="Áo Polo Dệt Kim", cat="ao-polo", gender="MEN", price=349000,
         colors=["Be", "Đen"], sizes=LETTER, stock=10, pop=4,
         images={"Be": ["1586363104862-3a5e2ab60d99", "1625910513394-ea511bed44ca"]},
         desc="Len dệt kim mỏng, cổ polo không cúc. Mặc mùa thu hoặc phòng máy lạnh."),
    dict(slug="ao-so-mi-oxford", sku="SMO", name="Áo Sơ Mi Oxford", cat="ao-so-mi", gender="MEN", price=359000,
         colors=["Trắng", "Xanh nhạt"], sizes=LETTER, stock=12, over={("Xanh nhạt", "XL"): 0}, pop=6,
         images={"Trắng": ["1603252109612-24fa03d145c8", "1612541122840-bf7071c968a2"], "Xanh nhạt": ["1620012253295-c15cc3e65df4", "1604695573706-53170668f6a6"]},
         desc="Vải oxford dày dặn, cổ button-down. Mặc sơ vin hoặc thả đều đẹp."),
    dict(slug="ao-so-mi-lua-nu", sku="SML", name="Áo Sơ Mi Lụa Nữ", cat="ao-so-mi", gender="WOMEN", price=329000,
         colors=["Kem", "Hồng"], sizes=["S", "M", "L"], stock=9, pop=4,
         images={"Kem": ["1761117228880-df2425bd70da", "1694243382362-14da84ba6a2d"], "Hồng": ["1761121317492-57feee4fc674"]},
         desc="Lụa mờ rủ nhẹ, không nhăn. Tay dài có thể xắn, hợp môi trường công sở."),
    dict(slug="ao-so-mi-linen", sku="SMN", name="Áo Sơ Mi Linen", cat="ao-so-mi", gender="UNISEX", price=389000,
         colors=["Be", "Trắng"], sizes=LETTER, stock=11, pop=4,
         images={"Be": ["1693443688057-85f57b872a3c", "1713881587420-113c1c43e28a"], "Trắng": ["1591357037205-166318b51afd"]},
         desc="Linen pha cotton thoáng mát, càng giặt càng mềm. Form suông thoải mái."),
    dict(slug="ao-so-mi-flannel-caro", sku="SMF", name="Áo Sơ Mi Flannel Caro", cat="ao-so-mi", gender="MEN", price=399000,
         colors=["Đỏ", "Xanh navy"], sizes=LETTER, stock=8, pop=3,
         images={"Đỏ": ["1611312449412-6cefac5dc3e4", "1588795904317-2f4ab1a0a852"], "Xanh navy": ["1698857494817-d244cb4231a8"]},
         desc="Flannel chải lông hai mặt, ấm vừa phải. Mặc riêng hoặc khoác ngoài áo thun."),
    dict(slug="ao-khoac-bomber", sku="AKB", name="Áo Khoác Bomber", cat="ao-khoac", gender="UNISEX", price=559000,
         colors=["Đen", "Rêu"], sizes=["M", "L", "XL"], stock=6, over={("Rêu", "XL"): 0}, pop=4,
         images={"Đen": ["1591047139829-d91aecb6caea", "1624548140129-74786c5f1279"], "Rêu": ["1602525582399-7ef5f604ff7e"]},
         desc="Vải dù hai lớp chống gió nhẹ, bo tay và gấu dệt kim. Lót trong mềm."),
    dict(slug="ao-khoac-jean", sku="AKJ", name="Áo Khoác Jean", cat="ao-khoac", gender="UNISEX", price=499000,
         colors=["Xanh"], sizes=LETTER, stock=7, pop=3,
         images={"Xanh": ["1611312449408-fcece27cdbb7", "1614699745279-2c61bd9d46b5"]},
         desc="Denim 12oz wash nhẹ, cúc đồng. Càng mặc càng lên màu đẹp."),
    dict(slug="ao-hoodie-ni", sku="AHN", name="Áo Hoodie Nỉ", cat="ao-khoac", gender="UNISEX", price=429000,
         colors=["Xám", "Đen", "Kem"], sizes=LETTER, stock=10, over={("Kem", "L"): 2}, pop=6,
         images={"Xám": ["1556821840-3a63f95609a7", "1564557287817-3785e38ec1f5"], "Đen": ["1680292783974-a9a336c10366", "1614214191247-5b2d3a734f1b"]},
         desc="Nỉ bông 350gsm, mũ hai lớp, túi kangaroo. Bo tay chắc chắn."),
    dict(slug="ao-blazer-nu", sku="ABN", name="Áo Blazer Nữ", cat="ao-khoac", gender="WOMEN", price=689000,
         colors=["Đen", "Be"], sizes=["S", "M", "L"], stock=5, pop=3,
         images={"Đen": ["1616065297556-f05bc00c9a3e", "1604904612715-47bf9d9bc670"], "Be": ["1594168087746-d94175b42394"]},
         desc="Blazer form suông, vai đệm mỏng, một hàng cúc. Lót lụa thoáng."),
    dict(slug="quan-jean-slim", sku="QJS", name="Quần Jean Slim", cat="quan-jean", gender="MEN", price=459000,
         colors=["Xanh", "Đen"], sizes=WAIST, stock=12, over={("Đen", "29"): 0}, pop=7,
         images={"Xanh": ["1542272604-787c3835535d", "1714729382668-7bc3bb261662"], "Đen": ["1718252540511-e958742e4165", "1516271099866-de31ba93ee4b"]},
         desc="Denim co giãn 2%, ống slim vừa phải. Wash bền màu."),
    dict(slug="quan-jean-ong-rong-nu", sku="QJR", name="Quần Jean Ống Rộng Nữ", cat="quan-jean", gender="WOMEN", price=479000,
         colors=["Xanh nhạt", "Trắng"], sizes=["S", "M", "L"], stock=9, pop=5,
         images={"Xanh nhạt": ["1598554747436-c9293d6a588f", "1683126257977-5142e52acc7e"], "Trắng": ["1616003471864-9abfeee24576"]},
         desc="Lưng cao, ống rộng suông dài chạm gót. Denim mềm không co giãn."),
    dict(slug="quan-kaki-chino", sku="QKC", name="Quần Kaki Chino", cat="quan-kaki", gender="MEN", price=399000,
         colors=["Be", "Đen", "Rêu"], sizes=WAIST, stock=14, pop=5,
         images={"Be": ["1473966968600-fa801b869a1a", "1601561446301-fecc99036f4b"]},
         desc="Kaki cotton twill, ống côn nhẹ. Lên đồ công sở hay dạo phố đều hợp."),
    dict(slug="quan-tay-nu", sku="QTN", name="Quần Tây Nữ", cat="quan-kaki", gender="WOMEN", price=429000,
         colors=["Đen", "Kem"], sizes=["S", "M", "L"], stock=8, pop=3,
         images={"Đen": ["1580651214613-f4692d6d138f"], "Kem": ["1789110519976-ea1f044db897", "1789110520148-bb52ba37759b"]},
         desc="Vải tuyết mưa đứng form, lưng cao có ly. Không nhăn khi ngồi lâu."),
    dict(slug="quan-short-kaki", sku="QSK", name="Quần Short Kaki", cat="quan-short", gender="MEN", price=249000,
         colors=["Be", "Xanh navy"], sizes=WAIST, stock=0, pop=4,
         images={"Be": ["1740512922260-543b1b83c986", "1621496503717-095a410e1566"]},
         desc="Short kaki dài trên gối, túi chéo. Đang hết hàng toàn bộ."),
    dict(slug="quan-short-the-thao", sku="QST", name="Quần Short Thể Thao", cat="quan-short", gender="UNISEX", price=199000,
         colors=["Đen", "Xám"], sizes=LETTER, stock=20, pop=4, images={},
         desc="Vải thun lạnh nhanh khô, lưng thun có dây rút, túi khoá kéo."),
    dict(slug="dam-suong-linen", sku="DSL", name="Đầm Suông Linen", cat="vay-dam", gender="WOMEN", price=489000,
         colors=["Be", "Trắng"], sizes=["S", "M", "L"], stock=7, pop=5,
         images={"Be": ["1625158244856-e5e20f733c1f", "1747396206869-75ea57b325ce"], "Trắng": ["1578747522302-b987fbec4465"]},
         desc="Linen dáng suông dài qua gối, cổ tròn, có túi hai bên."),
    dict(slug="chan-vay-midi", sku="CVM", name="Chân Váy Midi", cat="vay-dam", gender="WOMEN", price=359000,
         colors=["Đen", "Nâu"], sizes=["S", "M", "L"], stock=8, over={("Nâu", "S"): 1}, pop=4,
         images={"Đen": ["1509087859087-a384654eca4d"], "Nâu": ["1789110520324-9e4d30ad899b", "1762741312879-001acdf2c904"]},
         desc="Chân váy xếp ly dài qua bắp chân, lưng thun sau. Đi làm, đi chơi đều được."),
    dict(slug="dam-hoa-nhi", sku="DHN", name="Đầm Hoa Nhí", cat="vay-dam", gender="WOMEN", price=459000,
         colors=["Xanh", "Đỏ"], sizes=["S", "M", "L"], stock=6, pop=5,
         images={"Xanh": ["1496747611176-843222e1e57c", "1715852700550-6436320162e6"], "Đỏ": ["1542295669297-4d352b042bca"]},
         desc="Voan hoa nhí hai lớp, eo chun, tay phồng nhẹ. Hợp đi biển, dạo phố."),
    dict(slug="ao-thun-test-gia-re", sku="TEST", name="Áo Thun Test Giá Rẻ", cat="ao-thun", gender="UNISEX", price=2000,
         colors=["Trắng", "Đen"], sizes=["M", "L"], stock=100, pop=0, prices={("Trắng", "L"): 3000, ("Đen", "M"): 4000, ("Đen", "L"): 5000},
         images={}, desc="Sản phẩm dùng để thử thanh toán thật với số tiền nhỏ."),
]

FIRST = ["Anh", "Bình", "Châu", "Dũng", "Giang", "Hà", "Hải", "Hạnh", "Hoa", "Hùng", "Khánh", "Lan", "Linh", "Long", "Mai",
         "Minh", "Nam", "Ngọc", "Nhung", "Phong", "Phương", "Quân", "Quỳnh", "Sơn", "Tâm", "Thảo", "Trang", "Tuấn", "Vy", "Yến"]
LAST = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương"]
MIDDLE = ["Văn", "Thị", "Minh", "Ngọc", "Thanh", "Hoàng", "Gia", "Thu", "Đức", "Bảo"]
PLACES = [
    ("TP. Hồ Chí Minh", ["Phường Bến Nghé", "Phường Bến Thành", "Phường Tân Định", "Phường Thảo Điền", "Phường Chánh Hưng"],
     ["Nguyễn Huệ", "Lê Lợi", "Hai Bà Trưng", "Điện Biên Phủ", "Xa lộ Hà Nội", "Trần Thị Nơi"]),
    ("Hà Nội", ["Phường Hàng Bạc", "Phường Láng Hạ", "Phường Dịch Vọng", "Phường Kim Mã"],
     ["Hàng Bạc", "Láng Hạ", "Xuân Thủy", "Kim Mã", "Nguyễn Chí Thanh"]),
    ("Đà Nẵng", ["Phường Hải Châu", "Phường Thạc Gián", "Phường An Hải"], ["Bạch Đằng", "Nguyễn Văn Linh", "Võ Văn Kiệt"]),
    ("Cần Thơ", ["Phường Tân An", "Phường Xuân Khánh"], ["Hòa Bình", "Mậu Thân", "30 Tháng 4"]),
    ("Hải Phòng", ["Phường Máy Tơ", "Phường Lạch Tray"], ["Lạch Tray", "Lê Hồng Phong", "Điện Biên Phủ"]),
]
NOTES = [None] * 6 + ["Giao giờ hành chính", "Gọi trước khi giao", "Để ở bảo vệ giúp em", "Giao sau 18h", "Gói quà giúp mình"]
CANCEL_REASONS = ["Đổi ý không mua nữa", "Đặt nhầm size", "Muốn đổi sang màu khác", "Tìm được chỗ khác rẻ hơn"]
CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def q(value) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int,)):
        return str(value)
    if isinstance(value, datetime):
        return "'" + value.isoformat() + "'"
    return "'" + str(value).replace("'", "''") + "'"


def money(v: int) -> str:
    return f"{v:,}".replace(",", ".") + " VND"


def download_images() -> list[str]:
    IMAGE_DIR.mkdir(parents=True, exist_ok=True)
    ids = []
    for p in PRODUCTS:
        for photo_ids in p["images"].values():
            ids.extend(i for i in photo_ids if i not in ids)
    for pid in ids:
        target = IMAGE_DIR / f"{pid}.jpg"
        if target.exists():
            continue
        req = urllib.request.Request(UNSPLASH.format(id=pid), headers={"User-Agent": "seed-script"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            target.write_bytes(resp.read())
        print("downloaded", target.name)
    SOURCES_OUT.write_text(
        "# Nguồn ảnh mẫu\n\nẢnh lấy từ Unsplash, dùng theo [Unsplash License](https://unsplash.com/license) (miễn phí, không bắt buộc ghi công).\n"
        "Script `demo.py` tải về `uploads/images/seed/`.\n\n"
        + "\n".join(f"- `{pid}.jpg`: https://images.unsplash.com/photo-{pid}" for pid in ids)
        + "\n", encoding="utf-8")
    return ids


class Ids:
    def __init__(self):
        self.n = {}

    def next(self, table: str) -> int:
        self.n[table] = self.n.get(table, 0) + 1
        return self.n[table]


def main() -> None:
    download_images()
    ids = Ids()
    out: list[str] = ["BEGIN;"]
    tables = ["payments", "order_status_history", "stock_movements", "order_items", "orders", "cart_items", "addresses",
              "sessions", "user_tokens", "users", "model_images", "inventories", "item_models", "items", "categories"]
    out.append("TRUNCATE " + ", ".join(tables) + " RESTART IDENTITY CASCADE;")

    start = NOW - timedelta(days=DAYS + 30)

    for i, (slug, name) in enumerate(CATEGORIES):
        ids.next("categories")
        out.append(f"INSERT INTO categories (name, slug, sort_order) VALUES ({q(name)}, {q(slug)}, {i + 1});")
    cat_id = {slug: i + 1 for i, (slug, _) in enumerate(CATEGORIES)}

    models = []  # dicts with id, product, color, size, price, sku, image
    for p in PRODUCTS:
        item_id = ids.next("items")
        created = start + timedelta(days=rng.randint(0, 20), hours=rng.randint(8, 18))
        out.append("INSERT INTO items (category_id, name, slug, description, gender, status, created_at, updated_at) VALUES "
                   f"({cat_id[p['cat']]}, {q(p['name'])}, {q(p['slug'])}, {q(p['desc'])}, {q(p['gender'])}, {q(p.get('status', 'ACTIVE'))}, {q(created)}, {q(created)});")
        order = 0
        for color in p["colors"]:
            photos = p["images"].get(color, [])
            for size in p["sizes"]:
                mid = ids.next("item_models")
                sku = f"{p['sku']}-{SLUG[color]}-{size}"
                price = p.get("prices", {}).get((color, size), p["price"])
                out.append("INSERT INTO item_models (item_id, sku, color, color_hex, size, price, sort_order, created_at, updated_at) VALUES "
                           f"({item_id}, {q(sku)}, {q(color)}, {q(HEX[color])}, {q(size)}, {price}, {order}, {q(created)}, {q(created)});")
                order += 1
                for k, photo in enumerate(photos):
                    ids.next("model_images")
                    out.append(f"INSERT INTO model_images (model_id, url, sort_order) VALUES ({mid}, {q(f'{IMAGE_URL}/{photo}.jpg')}, {k});")
                models.append(dict(id=mid, p=p, color=color, size=size, price=price, sku=sku, created=created,
                                   image=f"{IMAGE_URL}/{photos[0]}.jpg" if photos else None,
                                   final=p.get("over", {}).get((color, size), p["stock"])))

    # users
    users = []
    def add_user(email, name, phone, role, created, verified=True, locked=False):
        uid = ids.next("users")
        h = ADMIN_HASH if role == "ADMIN" else CUSTOMER_HASH
        out.append("INSERT INTO users (email, password_hash, full_name, phone, role, created_at, updated_at, email_verified_at, locked_at) VALUES "
                   f"({q(email)}, {q(h)}, {q(name)}, {q(phone)}, {q(role)}, {q(created)}, {q(created)}, "
                   f"{q(created + timedelta(minutes=7)) if verified else 'NULL'}, {q(created + timedelta(days=20)) if locked else 'NULL'});")
        u = dict(id=uid, email=email, name=name, phone=phone, role=role, created=created, verified=verified, locked=locked, addresses=[])
        users.append(u)
        return u

    admin = add_user("admin@test.local", "Quản trị viên", None, "ADMIN", start)
    add_user("quanly@test.local", "Lê Quản Lý", "0901000002", "ADMIN", start + timedelta(days=3))
    fixed = [
        ("khach@test.local", "Nguyễn Văn A", "0912345678", True, False),
        ("khach2@test.local", "Trần Thị B", "0987654321", True, False),
        ("chuaxacthuc@test.local", "Phạm Chưa Xác Thực", None, False, False),
        ("khoa@test.local", "Lê Văn C", None, True, True),
    ]
    customers = []
    for email, name, phone, verified, locked in fixed:
        customers.append(add_user(email, name, phone, "CUSTOMER", start + timedelta(days=rng.randint(1, 15)), verified, locked))
    used_names = set()
    for n in range(3, 31):
        while True:
            name = f"{rng.choice(LAST)} {rng.choice(MIDDLE)} {rng.choice(FIRST)}"
            if name not in used_names:
                used_names.add(name)
                break
        created = NOW - timedelta(days=rng.randint(0, DAYS + 20), hours=rng.randint(0, 12))
        phone = f"09{rng.randint(10000000, 99999999)}" if rng.random() < 0.8 else None
        verified = rng.random() > 0.12
        customers.append(add_user(f"khach{n:02d}@test.local", name, phone, "CUSTOMER", created, verified, locked=(n == 17)))

    # addresses
    for u in customers:
        if not u["verified"]:
            continue
        for k in range(1 if rng.random() < 0.7 else 2):
            province, wards, streets = rng.choice(PLACES)
            aid = ids.next("addresses")
            phone = u["phone"] or f"03{rng.randint(10000000, 99999999)}"
            out.append("INSERT INTO addresses (user_id, recipient_name, recipient_phone, province, ward, street_address, is_default, created_at) VALUES "
                       f"({u['id']}, {q(u['name'])}, {q(phone)}, {q(province)}, {q(rng.choice(wards))}, {q(f'{rng.randint(1, 250)} {rng.choice(streets)}')}, "
                       f"{q(k == 0)}, {q(u['created'] + timedelta(hours=1))});")
            u["addresses"].append(aid)

    buyers = [u for u in customers if u["addresses"]]
    sellable = [m for m in models if m["p"].get("status", "ACTIVE") == "ACTIVE" and m["p"]["pop"] > 0]
    weights = [m["p"]["pop"] for m in sellable]

    # orders
    sold = {m["id"]: 0 for m in models}
    movements = []  # (model_id, order_id, change, reason, at)
    payment_rows = []
    codes = set()
    txn = 106500000
    n_orders = 210
    order_times = sorted(NOW - timedelta(minutes=int((DAYS * 24 * 60) * (rng.random() ** 1.35))) for _ in range(n_orders))
    for created in order_times:
        user = rng.choice([u for u in buyers if u["created"] < created] or buyers)
        if user["created"] > created:
            continue
        oid = ids.next("orders")
        while True:
            code = "DH" + created.strftime("%y%m%d") + "".join(rng.choice(CODE_CHARS) for _ in range(6))
            if code not in codes:
                codes.add(code)
                break
        lines = {}
        for _ in range(rng.choice([1, 1, 1, 2, 2, 3])):
            m = rng.choices(sellable, weights)[0]
            lines[m["id"]] = (m, lines.get(m["id"], (m, 0))[1] + rng.choice([1, 1, 1, 2]))
        subtotal = sum(m["price"] * qty for m, qty in lines.values())
        fee = 30000
        total = subtotal + fee
        method = "BANK_QR" if rng.random() < 0.6 else "COD"
        age = (NOW - created).total_seconds() / 86400
        r = rng.random()
        if age > 10:
            status = "DELIVERED" if r < 0.78 else "CANCELLED" if r < 0.92 else "RETURNED"
        elif age > 4:
            status = "DELIVERED" if r < 0.45 else "SHIPPING" if r < 0.75 else "CONFIRMED" if r < 0.85 else "CANCELLED"
        elif age > 1:
            status = "SHIPPING" if r < 0.35 else "CONFIRMED" if r < 0.7 else "PENDING" if r < 0.9 else "CANCELLED"
        else:
            status = "PENDING" if r < 0.6 else "CONFIRMED" if r < 0.85 else "CANCELLED"

        # timeline
        t_paid = created + timedelta(minutes=rng.randint(1, 8)) if method == "BANK_QR" else None
        cancelled_unpaid = status == "CANCELLED" and method == "BANK_QR" and rng.random() < 0.5
        if cancelled_unpaid:
            t_paid = None
        span = max(NOW - created, timedelta(minutes=30))
        t_conf = created + min(timedelta(hours=rng.uniform(1, 20)), span * 0.3)
        t_ship = t_conf + min(timedelta(hours=rng.uniform(4, 30)), span * 0.3)
        t_deliv = t_ship + min(timedelta(hours=rng.uniform(20, 70)), span * 0.3)
        t_ret = t_deliv + min(timedelta(days=rng.uniform(1, 4)), span * 0.05)

        history = [(None, "PENDING", user["id"], "Order placed", created)]
        pay_status, paid_at, cancel_reason, t_c = "UNPAID", None, None, None
        if t_paid:
            pay_status, paid_at = "PAID", t_paid
            txn += rng.randint(3, 900)
            ref = f"FT{created.strftime('%y%j')}{rng.randint(10**8, 10**9 - 1)}"
            content = f"{code} {''.join(rng.choice(CODE_CHARS) for _ in range(8))}/{rng.randint(100000, 999999)}"
            payment_rows.append((oid, str(txn), total, content, t_paid, ref, "APPLIED", None, code))
            history.append(("PENDING", "PENDING", None, f"Bank transfer of {money(total)} received, order is paid", t_paid))
        if status == "CANCELLED":
            if cancelled_unpaid:
                t_c = created + timedelta(minutes=10)
                history.append(("PENDING", "CANCELLED", None, "Payment not received in time", t_c))
                cancel_reason = "Payment not received in time"
            elif rng.random() < 0.5 and not t_paid:
                t_c = created + timedelta(minutes=rng.randint(5, 300))
                history.append(("PENDING", "CANCELLED", user["id"], "Cancelled by customer", t_c))
                cancel_reason = "Cancelled by customer"
            else:
                t_c = t_conf
                reason = rng.choice(CANCEL_REASONS)
                history.append(("PENDING", "CANCELLED", admin["id"], reason, t_c))
                cancel_reason = reason
                if t_paid:
                    history.append(("CANCELLED", "CANCELLED", admin["id"], f"Payment refunded: Hoàn tiền do khách huỷ", t_c + timedelta(hours=3)))
                    pay_status = "REFUNDED"
        else:
            if status in ("CONFIRMED", "SHIPPING", "DELIVERED", "RETURNED"):
                history.append(("PENDING", "CONFIRMED", admin["id"], None, t_conf))
            if status in ("SHIPPING", "DELIVERED", "RETURNED"):
                history.append(("CONFIRMED", "SHIPPING", admin["id"], None, t_ship))
            if status in ("DELIVERED", "RETURNED"):
                history.append(("SHIPPING", "DELIVERED", admin["id"], None, t_deliv))
                if method == "COD":
                    pay_status, paid_at = "PAID", t_deliv
            if status == "RETURNED":
                history.append(("DELIVERED", "RETURNED", admin["id"], "Khách trả hàng do không vừa", t_ret))
                if rng.random() < 0.7:
                    history.append(("RETURNED", "RETURNED", admin["id"], "Payment refunded: Hoàn tiền trả hàng", t_ret + timedelta(hours=5)))
                    pay_status = "REFUNDED"
        updated = history[-1][4]
        expires = created + timedelta(minutes=10) if method == "BANK_QR" else None
        note = rng.choice(NOTES)
        out.append("INSERT INTO orders (code, user_id, address_id, status, payment_method, payment_status, subtotal, shipping_fee, total, note, "
                   "payment_expires_at, paid_at, cancel_reason, created_at, updated_at) VALUES "
                   f"({q(code)}, {user['id']}, {rng.choice(user['addresses'])}, {q(status)}, {q(method)}, {q(pay_status)}, {subtotal}, {fee}, {total}, {q(note)}, "
                   f"{q(expires)}, {q(paid_at)}, {q(cancel_reason)}, {q(created)}, {q(updated)});")
        for m, qty in lines.values():
            ids.next("order_items")
            out.append("INSERT INTO order_items (order_id, model_id, item_name, sku, color, size, image_url, unit_price, quantity, line_total) VALUES "
                       f"({oid}, {m['id']}, {q(m['p']['name'])}, {q(m['sku'])}, {q(m['color'])}, {q(m['size'])}, {q(m['image'])}, {m['price']}, {qty}, {m['price'] * qty});")
            movements.append((m["id"], oid, -qty, "ORDER_PLACED", created))
            if status == "CANCELLED":
                movements.append((m["id"], oid, qty, "ORDER_CANCELLED", t_c))
            elif status == "RETURNED":
                movements.append((m["id"], oid, qty, "ORDER_RETURNED", t_ret))
            else:
                sold[m["id"]] += qty
        for frm, to, by, nt, at in history:
            out.append("INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note, created_at) VALUES "
                       f"({oid}, {q(frm)}, {q(to)}, {q(by)}, {q(nt)}, {q(at)});")

    # odd payments for the Giao dịch tabs
    def odd(order_code, oid, amount, content, at, result, note):
        nonlocal txn
        txn += rng.randint(3, 900)
        payment_rows.append((oid, str(txn), amount, content, at, f"FT{at.strftime('%y%j')}{rng.randint(10**8, 10**9 - 1)}", result, note, order_code))
    odd(None, None, 150000, "NGUYEN VAN NAM CHUYEN KHOAN", NOW - timedelta(days=2, hours=3), "UNMATCHED", "No order code in transfer content")
    odd(None, None, 289000, "THANH TOAN DON HANG AO POLO", NOW - timedelta(hours=20), "UNMATCHED", "No order code in transfer content")
    paid_open = [r for r in payment_rows if r[6] == "APPLIED"][-5]
    odd(paid_open[8], paid_open[0], paid_open[2], paid_open[3].split(" ")[0] + " CK LAN 2", paid_open[4] + timedelta(minutes=4), "EXCESS", "Order was already paid, refund required")

    for oid, txn_id, amount, content, at, ref, result, note, code in payment_rows:
        ids.next("payments")
        payload = ('{"id": %s, "gateway": "MBBank", "content": "%s", "transferType": "in", "accountNumber": "0000000000", '
                   '"referenceCode": "%s", "transferAmount": %d, "transactionDate": "%s"}') % (txn_id, content, ref, amount, at.strftime("%Y-%m-%d %H:%M:%S"))
        out.append("INSERT INTO payments (order_id, provider, provider_txn_id, amount, transfer_content, raw_payload, created_at, gateway, reference_code, transaction_at, result, note) VALUES "
                   f"({q(oid)}, 'SEPAY', {q(txn_id)}, {amount}, {q(content)}, {q(payload)}::jsonb, {q(at)}, 'MBBank', {q(ref)}, {q(at)}, {q(result)}, {q(note)});")

    # inventory: start stock = what was sold + what should be left; restocks at catalog creation
    for m in models:
        net_orders = sum(c for mid, _, c, _, _ in movements if mid == m["id"])
        initial = m["final"] - net_orders
        out.append(f"INSERT INTO inventories (model_id, quantity, updated_at) VALUES ({m['id']}, {m['final']}, {q(NOW)});")
        if initial > 0:
            movements.append((m["id"], None, initial, "ADMIN_ADJUST", m["created"] + timedelta(hours=1)))
    for mid, oid, change, reason, at in sorted(movements, key=lambda x: x[4]):
        out.append(f"INSERT INTO stock_movements (model_id, order_id, change, reason, created_at) VALUES ({mid}, {q(oid)}, {change}, {q(reason)}, {q(at)});")

    # carts
    active = [m for m in sellable if m["final"] > 0]
    for u in rng.sample([u for u in customers if u["verified"] and not u["locked"]], 9):
        for m in rng.sample(active, rng.randint(1, 3)):
            ids.next("cart_items")
            out.append(f"INSERT INTO cart_items (user_id, model_id, quantity, created_at) VALUES ({u['id']}, {m['id']}, {rng.randint(1, 2)}, {q(NOW - timedelta(hours=rng.randint(1, 200)))});")

    out.append("COMMIT;")
    SQL_OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"wrote {SQL_OUT.relative_to(ROOT)}: {len(models)} models, {len(users)} users, {ids.n.get('orders', 0)} orders, "
          f"{len(payment_rows)} payments, {ids.n.get('cart_items', 0)} cart items")


if __name__ == "__main__":
    main()
