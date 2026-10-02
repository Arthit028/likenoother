from pathlib import Path
from PIL import Image, ImageDraw

root = Path(r"C:\Users\uSeR\Documents\ChatGPT\Sale website")
source = root / "public" / "brand" / "likenoother-logo-white.png"
output = root / "public" / "og.png"

width, height = 1200, 630
cream = (245, 242, 234)
ink = (23, 23, 23)

canvas = Image.new("RGB", (width, height), cream)
logo = Image.open(source).convert("L")
logo.thumbnail((360, 360), Image.Resampling.LANCZOS)

# Turn the existing black-on-white mark into a transparent black mark,
# preserving the hand-drawn edges while letting the cream canvas show through.
alpha = logo.point(lambda value: 255 - value)
mark = Image.new("RGBA", logo.size, ink + (0,))
mark.putalpha(alpha)
canvas.paste(mark, ((width - logo.width) // 2, (height - logo.height) // 2), mark)

# A restrained hairline anchors the centered mark without adding new messaging.
draw = ImageDraw.Draw(canvas)
line_y = (height + logo.height) // 2 + 46
draw.line((width // 2 - 120, line_y, width // 2 + 120, line_y), fill=ink, width=2)

canvas.save(output, format="PNG", optimize=True)
print(output)
