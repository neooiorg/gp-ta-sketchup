"""Run with python -m unittest discover -s tests (requires requirements.txt)."""
import json
from pathlib import Path
import tempfile
import unittest

import skppy as sk

from portable_reader import convert, layout, references, typed


class ReaderTest(unittest.TestCase):
    def test_repeated_ids_and_signed_dimensions(self):
        self.assertEqual(references({1: [bytes.fromhex('0301000102ff01')]}, 1), [65537, 511])
        self.assertEqual(typed('thickness', 0, bytes.fromhex('a7380400000078000000')).int_value, 120)

    def test_levels(self):
        data = json.dumps(dict(current='s', sets=[dict(id='s', levels=[
            dict(id='0', name='Basement', height=3200, under=True),
            dict(id='1', name='Floor', height=3600)])])).encode()
        header = bytes.fromhex('b43610000000')+b'AISuLayout_Sets2json'+bytes.fromhex('a43800000000ad38')
        self.assertEqual([x['z'] for x in layout(header+len(data).to_bytes(4,'little')+data)], [-3200,0])

    def test_import_without_sketchup(self):
        with tempfile.TemporaryDirectory() as work:
            path, dest = Path(work)/'demo.skp', Path(work)/'packet'
            model = sk.new_model()
            definition, group = model.add_group('Demo')
            definition.entities.add_face([(0,0,0),(20,0,0),(20,10,0),(0,10,0)])
            attrs = sk.AttributeDictionary(name='AISuBuild', entries=[
                sk.AttributeDictionaryEntry(key='type',value_type=3,string_value='beam'),
                sk.AttributeDictionaryEntry(key='length',value_type=1,float_value=508)])
            model.entities.attribute_dictionaries_by_entity_id[group.id] = [attrs]
            model.attribute_dictionaries_by_object_id[group.id] = [attrs]
            sk.save(model, path)
            convert(path, -2, dest)
            with dest.open('rb') as f:
                meta = json.loads(f.read(int.from_bytes(f.read(4),'little')))
                self.assertEqual(meta['bim'][meta['parts'][0][4]]['length'], 508)
                self.assertEqual(len(f.read()), sum(part[2] for part in meta['parts'])*12)
            path.write_bytes(b'not a model')
            with self.assertRaises(ValueError):
                convert(path, -2, dest)
