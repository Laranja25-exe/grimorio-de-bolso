"""Gera os ícones do app a partir dos desenhos em src-tauri/icons/source (B-04).

O ícone é o selo de cera com o d20. Até 40 px usa `selo-pequeno.svg` (d20 grande e claro, para ser
legível no título da janela e nas listas do Windows); acima disso, `selo.svg`. O .ico leva os dois:
o Windows escolhe a imagem pelo tamanho.

Uso (na pasta apps/desktop): python3 scripts/icon/build.py   — precisa do rsvg-convert e do Pillow.
"""

import io
import struct
import subprocess
from pathlib import Path

from PIL import Image

ICONS = Path(__file__).resolve().parents[2] / "src-tauri" / "icons"
SOURCE = ICONS / "source"
SMALL_MAX = 40


def render(size: int) -> bytes:
    svg = SOURCE / ("selo-pequeno.svg" if size <= SMALL_MAX else "selo.svg")
    return subprocess.run(
        ["rsvg-convert", "-w", str(size), "-h", str(size), "-f", "png", str(svg)],
        check=True,
        capture_output=True,
    ).stdout


def write_png(name: str, size: int) -> None:
    (ICONS / name).write_bytes(render(size))


def write_ico(sizes: list[int]) -> None:
    """ICO com uma imagem PNG por tamanho (aceito pelo Windows Vista em diante)."""
    images = [render(s) for s in sizes]
    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    entries = b""
    for size, data in zip(sizes, images):
        dim = 0 if size >= 256 else size
        entries += struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    (ICONS / "icon.ico").write_bytes(header + entries + b"".join(images))


def write_icns() -> None:
    big = Image.open(io.BytesIO(render(1024))).convert("RGBA")
    extra = [Image.open(io.BytesIO(render(s))).convert("RGBA") for s in (16, 32, 64, 128, 256, 512)]
    big.save(ICONS / "icon.icns", append_images=extra)


def main() -> None:
    for name, size in {
        "32x32.png": 32,
        "64x64.png": 64,
        "128x128.png": 128,
        "128x128@2x.png": 256,
        "icon.png": 512,
        "Square30x30Logo.png": 30,
        "Square44x44Logo.png": 44,
        "Square71x71Logo.png": 71,
        "Square89x89Logo.png": 89,
        "Square107x107Logo.png": 107,
        "Square142x142Logo.png": 142,
        "Square150x150Logo.png": 150,
        "Square284x284Logo.png": 284,
        "Square310x310Logo.png": 310,
        "StoreLogo.png": 50,
    }.items():
        write_png(name, size)
    write_ico([16, 20, 24, 32, 40, 48, 64, 96, 128, 256])
    write_icns()
    print("ícones gerados em", ICONS)


if __name__ == "__main__":
    main()
