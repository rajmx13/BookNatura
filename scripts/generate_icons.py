import os
import math
from PIL import Image, ImageDraw, ImageFont

def create_gradient_circle_or_rect(width, height):
    base = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(base)

    # Rounded rectangle coordinates with padding
    pad = 24
    corner_radius = 110

    # Draw vibrant linear gradient (Pink-600 #db2777 to Rose-500 #f43f5e)
    # create a gradient buffer
    gradient = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(gradient)

    start_color = (219, 39, 119)   # #db2777
    end_color = (244, 63, 94)      # #f43f5e
    accent_gold = (251, 191, 36)   # #fbbf24

    for y in range(height):
        ratio = y / height
        r = int(start_color[0] + (end_color[0] - start_color[0]) * ratio)
        g = int(start_color[1] + (end_color[1] - start_color[1]) * ratio)
        b = int(start_color[2] + (end_color[2] - start_color[2]) * ratio)
        gdraw.line([(0, y), (width, y)], fill=(r, g, b, 255))

    # Mask for rounded square
    mask = Image.new("L", (width, height), 0)
    mask_draw = ImageDraw.Draw(mask)
    mask_draw.rounded_rectangle([pad, pad, width - pad, height - pad], radius=corner_radius, fill=255)

    # Apply mask
    base.paste(gradient, (0, 0), mask)

    # Subtle inner border for premium glass/card feel
    bdraw = ImageDraw.Draw(base)
    bdraw.rounded_rectangle([pad, pad, width - pad, height - pad], radius=corner_radius, outline=(255, 255, 255, 90), width=6)

    # Decorative catalogue / leaf emblem in the center
    cx, cy = width // 2, height // 2 - 10

    # Draw stylised "CI" letters / catalogue monogram
    try:
        font = ImageFont.truetype("arial.ttf", 160)
        sub_font = ImageFont.truetype("arial.ttf", 44)
    except Exception:
        font = ImageFont.load_default()
        sub_font = ImageFont.load_default()

    # Draw text shadow
    bdraw.text((cx + 3, cy - 35 + 4), "CI", fill=(120, 10, 60, 140), font=font, anchor="mm")
    # Draw text main
    bdraw.text((cx, cy - 35), "CI", fill=(255, 255, 255, 255), font=font, anchor="mm")

    # Decorative underline
    bdraw.line([(cx - 70, cy + 60), (cx + 70, cy + 60)], fill=accent_gold, width=8)

    # Subtitle "CATÁLOGO"
    bdraw.text((cx, cy + 105), "NATURA", fill=(255, 255, 255, 230), font=sub_font, anchor="mm")

    return base

def main():
    target_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../electron/assets"))
    os.makedirs(target_dir, exist_ok=True)

    print("[*] Gerando icones da aplicacao...")
    icon_512 = create_gradient_circle_or_rect(512, 512)
    png_path = os.path.join(target_dir, "icon.png")
    icon_512.save(png_path, "PNG")
    print(f"[OK] Icone PNG salvo: {png_path}")

    # Multi-size Windows ICO
    ico_path = os.path.join(target_dir, "icon.ico")
    icon_sizes = [(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)]
    icon_512.save(ico_path, format="ICO", sizes=icon_sizes)
    print(f"[OK] Icone ICO multi-resolucao salvo: {ico_path}")

    # Tray icon (32x32 transparent)
    tray_32 = icon_512.resize((32, 32), Image.Resampling.LANCZOS)
    tray_png_path = os.path.join(target_dir, "tray-icon.png")
    tray_32.save(tray_png_path, "PNG")

    tray_ico_path = os.path.join(target_dir, "tray-icon.ico")
    tray_32.save(tray_ico_path, format="ICO", sizes=[(32, 32), (16, 16)])
    print(f"[OK] Icones do Tray salvos: {tray_png_path}, {tray_ico_path}")

if __name__ == "__main__":
    main()
