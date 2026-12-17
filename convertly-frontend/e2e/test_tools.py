import io, os, re, zipfile
import cv2, numpy as np
from PIL import Image
from pypdf import PdfReader
from conftest import BASE, fixture


def open_tool(page, slug, ready='input[type=file]'):
    page.goto(f'{BASE}/{slug}')
    page.wait_for_selector(ready, state='attached')


def upload(page, *names):
    page.set_input_files('input[type=file]', [fixture(n) for n in names])


def rows(page):
    return page.locator('ul[aria-label="Results"] > li')


def wait_rows(page, n, timeout=60000):
    page.wait_for_function(
        "n => document.querySelectorAll('ul[aria-label=\"Results\"] > li').length >= n && !document.querySelector('[role=status]')?.textContent.trim()",
        arg=n, timeout=timeout)


def download(page, row_index=0):
    with page.expect_download() as d:
        rows(page).nth(row_index).get_by_role('button', name=re.compile('Download')).click()
    return d.value


def bytes_of(dl):
    with open(dl.path(), 'rb') as f:
        return f.read()


def img_of(dl):
    return Image.open(io.BytesIO(bytes_of(dl)))


def no_errors(page):
    assert not page.problems, page.problems


def test_compress_image(page):
    open_tool(page, 'compress-image')
    upload(page, 'photo.jpg')
    wait_rows(page, 1)
    original = os.path.getsize(fixture('photo.jpg'))
    first = download(page)
    assert first.suggested_filename == 'photo-compressed.jpg'
    size80 = len(bytes_of(first))
    assert size80 < original
    page.locator('#q').fill('30')
    wait_rows(page, 1)
    assert len(bytes_of(download(page))) < size80
    page.select_option('#out', 'webp')
    wait_rows(page, 1)
    dl = download(page)
    assert dl.suggested_filename.endswith('.webp') and bytes_of(dl)[8:12] == b'WEBP'
    page.select_option('#ms', '800')
    wait_rows(page, 1)
    assert max(img_of(download(page)).size) == 800
    no_errors(page)


def test_compress_multiple_zip_and_chain(page):
    open_tool(page, 'compress-image')
    upload(page, 'photo.jpg', 'graphic.png')
    wait_rows(page, 2)
    with page.expect_download() as d:
        page.get_by_role('button', name='Download All (.zip)').click()
    names = zipfile.ZipFile(d.value.path()).namelist()
    assert len(names) == 2
    page.get_by_role('button', name='Compress to Exact KB').click()
    page.wait_for_url('**/compress-image-to-kb')
    wait_rows(page, 2)
    no_errors(page)


def test_compress_to_exact_kb(page):
    open_tool(page, 'compress-image-to-kb')
    upload(page, 'photo.jpg')
    page.get_by_role('button', name='50 KB', exact=True).click()
    wait_rows(page, 1)
    assert len(bytes_of(download(page))) <= 50 * 1024
    page.get_by_role('button', name='20 KB', exact=True).click()
    wait_rows(page, 1)
    assert len(bytes_of(download(page))) <= 20 * 1024
    no_errors(page)


def test_webp_to_jpg_png(page):
    open_tool(page, 'webp-to-jpg')
    upload(page, 'photo.webp')
    wait_rows(page, 1)
    assert bytes_of(download(page))[:3] == b'\xff\xd8\xff'
    page.get_by_role('button', name='PNG', exact=True).click()
    wait_rows(page, 1)
    dl = download(page)
    assert dl.suggested_filename == 'photo.png' and bytes_of(dl)[:4] == b'\x89PNG'
    no_errors(page)


def test_jpg_to_webp(page):
    open_tool(page, 'jpg-to-webp')
    upload(page, 'photo.jpg', 'graphic.png')
    wait_rows(page, 2)
    for i in range(2):
        data = bytes_of(download(page, i))
        assert data[:4] == b'RIFF' and data[8:12] == b'WEBP'
    no_errors(page)


def test_heic_to_jpg_png(page):
    open_tool(page, 'heic-to-jpg')
    upload(page, 'photo.heic')
    wait_rows(page, 1, 120000)
    img = img_of(download(page))
    assert img.format == 'JPEG' and img.size == (1200, 900)
    page.get_by_role('button', name='PNG', exact=True).click()
    wait_rows(page, 1, 120000)
    assert img_of(download(page)).format == 'PNG'
    no_errors(page)


def test_merge_pdf_reorder(page):
    open_tool(page, 'merge-pdf')
    upload(page, 'a.pdf', 'b.pdf', 'c.pdf')
    page.get_by_role('button', name='Move c.pdf up').click()
    page.get_by_role('button', name='Move c.pdf up').click()
    page.get_by_role('button', name='Merge PDFs').click()
    wait_rows(page, 1)
    reader = PdfReader(download(page).path())
    assert len(reader.pages) == 9
    assert 'c.pdf page 1' in reader.pages[0].extract_text()
    no_errors(page)


def test_resize_image(page):
    open_tool(page, 'resize-image')
    upload(page, 'photo.jpg')
    page.locator('#rs-w').fill('800')
    wait_rows(page, 1)
    assert img_of(download(page)).size == (800, 600)
    page.get_by_role('button', name='By percentage').click()
    page.locator('#rs-p').fill('50')
    wait_rows(page, 1)
    assert img_of(download(page)).size == (800, 600)
    page.get_by_role('button', name='Social presets').click()
    page.select_option('#rs-preset', label='Facebook / Open Graph 1200 × 630')
    wait_rows(page, 1)
    assert img_of(download(page)).size == (1200, 630)
    page.select_option('#rs-fit', 'inside')
    wait_rows(page, 1)
    w, h = img_of(download(page)).size
    assert h == 630 and w <= 1200
    page.select_option('#rs-out', 'png')
    wait_rows(page, 1)
    assert img_of(download(page)).format == 'PNG'
    no_errors(page)


def test_png_to_ico(page):
    open_tool(page, 'png-to-ico')
    upload(page, 'icon-square.png')
    wait_rows(page, 1)
    data = bytes_of(download(page))
    assert data[:4] == b'\x00\x00\x01\x00' and int.from_bytes(data[4:6], 'little') == 3
    assert page.locator('ul[aria-label="Icon size previews"] img').count() == 3
    page.get_by_label('256 × 256').check()
    page.get_by_label('64 × 64').check()
    wait_rows(page, 1)
    data = bytes_of(download(page))
    assert int.from_bytes(data[4:6], 'little') == 5
    ico = Image.open(io.BytesIO(data))
    assert {16, 32, 48, 64, 256} == {s[0] for s in ico.ico.sizes()}
    no_errors(page)


def test_images_to_pdf(page):
    open_tool(page, 'images-to-pdf')
    upload(page, 'photo.jpg', 'graphic.png', 'photo.webp')
    page.get_by_role('button', name='Move photo.webp up').click()
    page.get_by_role('button', name='Create PDF').click()
    wait_rows(page, 1)
    dl = download(page)
    reader = PdfReader(dl.path())
    assert len(reader.pages) == 3
    box = reader.pages[0].mediabox
    assert round(float(box.width)) in (595, 842)
    raw = bytes_of(dl)
    with open(fixture('photo.jpg'), 'rb') as f:
        assert f.read() in raw, 'JPEG should be embedded without re-encoding'
    page.select_option('#pdf-size', 'fit')
    page.get_by_role('button', name='Create PDF').click()
    wait_rows(page, 1)
    first = PdfReader(download(page).path()).pages[0].mediabox
    assert abs(float(first.width) - (1600 * 0.75 + 2 * 10 * 72 / 25.4)) < 1
    no_errors(page)


def test_pdf_to_images(page):
    open_tool(page, 'pdf-to-jpg')
    upload(page, 'c.pdf')
    page.get_by_role('button', name='72 DPI').click()
    page.get_by_role('button', name='Convert to images', exact=True).click()
    wait_rows(page, 4)
    img = img_of(download(page))
    assert img.format == 'JPEG' and img.size == (595, 841)
    with page.expect_download() as d:
        page.get_by_role('button', name='Download All (.zip)').click()
    assert len(zipfile.ZipFile(d.value.path()).namelist()) == 4
    page.locator('#p2i-pages').fill('2, 4')
    page.get_by_role('button', name='PNG', exact=True).click()
    page.get_by_role('button', name='150 DPI').click()
    page.get_by_role('button', name='Convert to images', exact=True).click()
    wait_rows(page, 2)
    assert rows(page).count() == 2
    dl = download(page)
    assert dl.suggested_filename == 'c-page-2.png' and img_of(dl).size == (1240, 1753)
    page.locator('#p2i-pages').fill('9')
    assert 'does not exist' in page.locator('#p2i-err').inner_text()
    assert page.get_by_role('button', name='Convert to images', exact=True).is_disabled()
    no_errors(page)


def test_split_pdf(page):
    open_tool(page, 'split-pdf')
    upload(page, 'c.pdf')
    page.locator('#sp-ranges').fill('1-2, 4')
    page.get_by_role('button', name='Split PDF').click()
    wait_rows(page, 2)
    assert [len(PdfReader(download(page, i).path()).pages) for i in range(2)] == [2, 1]
    page.locator('#sp-ranges').fill('5-3')
    assert 'backwards' in page.locator('#sp-err').inner_text()
    page.locator('#sp-ranges').fill('1, 9')
    assert 'does not exist' in page.locator('#sp-err').inner_text()
    page.get_by_role('button', name='All ranges in one file').click()
    page.locator('#sp-ranges').fill('1, 3-4')
    page.get_by_role('button', name='Split PDF').click()
    wait_rows(page, 1)
    assert len(PdfReader(download(page).path()).pages) == 3
    page.get_by_role('button', name='One file per page').click()
    page.get_by_role('button', name='Split PDF').click()
    wait_rows(page, 4)
    with page.expect_download() as d:
        page.get_by_role('button', name='Download All (.zip)').click()
    assert len(zipfile.ZipFile(d.value.path()).namelist()) == 4
    no_errors(page)


def decode_qr(png_bytes):
    img = cv2.imdecode(np.frombuffer(png_bytes, np.uint8), cv2.IMREAD_COLOR)
    text, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    return text


def test_qr_code(page):
    open_tool(page, 'qr-code-generator', '#qr-url')
    page.locator('#qr-url').fill('https://example.com/a?b=1')
    page.wait_for_selector('img[alt="Generated QR code"]')
    with page.expect_download() as d:
        page.get_by_role('button', name='Download PNG').click()
    png = open(d.value.path(), 'rb').read()
    assert Image.open(io.BytesIO(png)).size == (512, 512)
    assert decode_qr(png) == 'https://example.com/a?b=1'
    with page.expect_download() as d:
        page.get_by_role('button', name='Download SVG').click()
    assert open(d.value.path()).read().lstrip().startswith('<?xml') or '<svg' in open(d.value.path()).read()
    page.get_by_role('button', name='Wi-Fi').click()
    page.locator('#qr-ssid').fill('My;Net')
    page.locator('#qr-pass').fill('p:a"ss')
    page.wait_for_function("() => document.querySelector('img[alt=\"Generated QR code\"]')")
    with page.expect_download() as d:
        page.get_by_role('button', name='Download PNG').click()
    assert decode_qr(open(d.value.path(), 'rb').read()) == 'WIFI:T:WPA;S:My\\;Net;P:p\\:a\\"ss;;'
    page.locator('#qr-fg').fill('#cccccc')
    assert 'Contrast' in page.get_by_role('alert').first.inner_text() or 'dark' in page.get_by_role('alert').first.inner_text()
    no_errors(page)


def test_zip_create_and_extract(page):
    open_tool(page, 'zip-files')
    upload(page, 'notes.txt', 'photo.jpg')
    page.locator('#zip-name').fill('bundle')
    page.get_by_role('button', name='Create ZIP').click()
    wait_rows(page, 1)
    dl = download(page)
    assert dl.suggested_filename == 'bundle.zip'
    assert sorted(zipfile.ZipFile(dl.path()).namelist()) == ['notes.txt', 'photo.jpg']
    page.get_by_role('button', name='Extract archive').click()
    page.set_input_files('input[type=file]', fixture('evil.zip'))
    page.wait_for_selector('ul[aria-label="Archive contents"]')
    assert page.locator('ul[aria-label="Archive contents"] > li').count() == 3
    assert page.get_by_role('button', name='Blocked').count() == 2
    with page.expect_download() as d:
        page.get_by_role('button', name='Download readme.txt').click()
    assert d.value.suggested_filename == 'readme.txt' and open(d.value.path()).read() == 'safe'
    no_errors(page)


def test_bad_inputs(page):
    open_tool(page, 'compress-image')
    upload(page, 'corrupt.jpg', 'photo.jpg')
    wait_rows(page, 1)
    assert rows(page).count() == 1
    assert 'corrupt.jpg' in page.get_by_role('alert').inner_text()
    page.set_input_files('input[type=file]', fixture('empty.jpg'))
    assert 'empty file' in page.locator('[role=status]').first.inner_text()
    page.set_input_files('input[type=file]', fixture('notes.txt'))
    assert 'not supported' in page.locator('[role=status]').first.inner_text()


def test_home_smart_dropzone(page):
    page.goto(BASE)
    page.wait_for_selector('input[type=file]', state='attached')
    upload(page, 'photo.heic')
    page.get_by_role('button', name='Convert to JPG').click()
    page.wait_for_url('**/heic-to-jpg')
    wait_rows(page, 1, 120000)
    no_errors(page)
