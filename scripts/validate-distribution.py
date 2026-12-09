"""Verify the generated download bundle without changing it."""
from pathlib import Path
from zipfile import ZipFile
import json, hashlib

site=Path(__file__).resolve().parents[1]
dist=site/'dist'
data=json.loads((dist/'content.json').read_text())
version=data['version']
folder=dist/'downloads'
with ZipFile(folder/f'27_Genel_Form_Sablonlari_{version}.zip') as archive:
    assert archive.testzip() is None
    assert len([n for n in archive.namelist() if n.endswith('.html')])==27
    for form in data['forms']:
        name=form['id']+'_Genel_Form_Sablonu.html'
        assert archive.read(name)==(folder/'formlar'/name).read_bytes(),name
book=folder/f'Egitmen_Pusulasi_El_Kitabi_{version}.html'
assert book.is_file()
manifest={'version':version,'component_versions':data['componentVersions'],'counts':{k:len(data[k]) for k in ['stages','gates','forms','methods','units','modalities','cases','sources']},'resources':[],'historical_files':['downloads/Egitmen_Pusulasi_El_Kitabi_1.0.html','downloads/27_Genel_Form_Sablonlari_1.0.zip','downloads/Ornek_Egitim_Uygulama_Plani.html']}
paths=[dist/name for name in ['index.html','app.mjs','core.mjs','workbook.mjs','exports.mjs','integrated.mjs','style.css','content.json']]+[book,folder/f'27_Genel_Form_Sablonlari_{version}.zip',folder/f'Ornek_Egitim_Uygulama_Plani_{version}.html']+sorted((folder/'formlar').glob('*.html'))
paths += sorted(p for p in (folder/'butunlesik').rglob('*') if p.is_file())
manifest['integrated_version']=data['integrated']['version']
manifest['historical_files'] += ['downloads/Egitmen_Pusulasi_El_Kitabi_1.1.0.html','downloads/27_Genel_Form_Sablonlari_1.1.0.zip','downloads/Ornek_Egitim_Uygulama_Plani_1.1.0.html']
for path in paths:
    assert path.is_file(),path
    manifest['resources'].append({'path':str(path.relative_to(dist)),'bytes':path.stat().st_size,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()})
(dist/'release.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'status':'passed','version':version,'verified_forms':27,'resources':len(paths)},ensure_ascii=False))
