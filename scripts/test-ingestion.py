"""Offline validity tests for the publication boundary."""
from copy import deepcopy
import unittest

import observatorio as obs
import boe
import ree


class ImportTests(unittest.TestCase):
    def setUp(self):
        self.base = obs.read_cut(obs.ARCHIVE / '2026-11')

    def test_duplicates(self):
        feature = {'attributes': {v: self.base['demand'][0][k] for k, v in obs.FIELDS['demand'].items()}}
        a = feature['attributes']
        a['PROVINCIA'] = 'Araba/Álava'
        with self.assertRaises(ValueError):
            obs.normalize('demand', [feature, feature])
        a['CAP_DISPONIBLE'] = None
        self.assertIsNone(obs.normalize('demand', [feature])[0]['available'])
        for bad in (-1, float('nan'), 'N/D'):
            a['CAP_DISPONIBLE'] = bad
            with self.assertRaises(ValueError):
                obs.normalize('demand', [feature])

    def test_refresh(self):
        new = deepcopy(self.base)
        new['demand'].reverse()
        new['demand'][0]['id'] += 100000
        self.assertEqual(obs.fingerprint(new), obs.fingerprint(self.base))
        new['demand'][0]['occupied'] += 1
        self.assertNotEqual(obs.fingerprint(new), obs.fingerprint(self.base))
        with self.assertRaises(ValueError):
            obs.validate_next(self.base, new)
        new['period'] = '2026-12'
        with self.assertRaises(ValueError):
            obs.validate_next(self.base, new)
        for src in new['sources'].values():
            src['edited'] += 1
        obs.validate_next(self.base, new)
        new['generation'] = new['generation'][:-10]
        with self.assertRaises(ValueError):
            obs.validate_next(self.base, new)

    def test_dates(self):
        self.assertEqual(obs.period_of([dict(attributes=dict(PERIODO='12027', ANIO=2027))]), '2027-01')
        with self.assertRaises(ValueError):
            obs.period_of([dict(attributes=dict(PERIODO='132027', ANIO=2027))])

    def test_links(self):
        p = ree.Documents(ree.PAGES['demand'])
        p.feed('<a href="/abc.xlsx">Datos</a><a href="https://example.org/a.pdf">Otro</a>')
        self.assertEqual(p.links, {'https://www.ree.es/abc.xlsx'})
        self.assertTrue(boe.matches('Instalación fotovoltaica en Álava'))
        self.assertFalse(boe.matches('Concurso público en Álava'))
        self.assertFalse(boe.matches('Línea eléctrica en Bizkaia'))


if __name__ == '__main__':
    unittest.main()
