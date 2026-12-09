"""Package the 27 generated blank forms; no participant data or network calls."""
from pathlib import Path
import json
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1] / 'dist' / 'downloads'
forms = sorted((root / 'formlar').glob('*.html'))
assert len(forms) == 27, 'Run export-resources.mjs first; expected 27 forms.'
version = json.loads((root.parent / 'content.json').read_text())['version']
path = root / f'27_Genel_Form_Sablonlari_{version}.zip'
with ZipFile(path, 'w', ZIP_DEFLATED) as archive:
    for form in forms:
        info = ZipInfo(form.name, (2026, 12, 9, 12, 0, 0))
        info.compress_type = ZIP_DEFLATED
        archive.writestr(info, form.read_bytes())
    info = ZipInfo('ONCE_OKUYUN.txt', (2026, 12, 9, 12, 0, 0))
    info.compress_type = ZIP_DEFLATED
    archive.writestr(info, '27 boş HTML form şablonu. Tarayıcıda alanları doldurduktan sonra Yazdır / PDF olarak kaydet kullanın; düzenlemeler HTML dosyasına otomatik kaydolmaz. Gerçek kayıtları kurumunuzun onaylı düzeninde saklayın. F18 hassas bildirim içindir; ayrıntıları siteye veya onaysız araca girmeyin. Bu paket gerçekleşmiş faaliyet veya insan onayı değildir.\n')
with ZipFile(path) as archive:
    assert archive.testzip() is None
print('27 formun ZIP paketi hazırlandı ve bütünlüğü doğrulandı.')
