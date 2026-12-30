"""Offline numeric and data-preservation tests. Uses only temporary outputs."""
import os,sys,unittest,tempfile,csv,io,copy,json
import numpy as np
from argparse import Namespace
from contextlib import redirect_stdout
from pathlib import Path
import fit

class Alignment(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.path=Path(self.temp.name)
        self.addCleanup(self.temp.cleanup)
        self.dataset=fit.ROOT/'authoring/survey/DemoYadi01'
        self.marks=self.dataset/'input/control.csv'
        self.rows=fit.load_marks(self.marks,'world','su-yadi')

    def test_real_files(self):
        saved=json.loads((self.dataset/'alignment.json').read_text(encoding='utf8'))
        for k,u in saved['sources'].items():self.assertEqual(fit.digest(self.dataset/'input'/k),u['sha256'])
        self.assertEqual(fit.digest(self.dataset/'local.obj'),saved['obj']['sha256'])
        m,stats,w=fit.solve(self.rows,'mm')
        self.assertEqual(stats['control']['n'],8);self.assertEqual(stats['check']['n'],2)
        self.assertLess(stats['control']['maxMm'],.00001)
        self.assertAlmostEqual(self.rows[-2]['distanceMm'],.5,5)
        self.assertAlmostEqual(self.rows[-1]['distanceMm'],1,5)
        # Adding an extreme outlier as an independent check may not move any control.
        self.rows[-2]['targetLocalM'][0]+=10000
        alt,_,_=fit.solve(self.rows,'mm')
        self.assertEqual(alt,m)

    def test_centred_transforms_and_inverse(self):
        m,stats,w=fit.solve(self.rows,'mm')
        points=np.asarray([r['source'] for r in self.rows])
        xyz=fit.transform(points,m)
        self.assertLess(np.max(np.abs(fit.inverse(xyz,m)-points)),.00001)
        matrix=np.array(m['matrix4x4'])
        direct=(matrix@np.c_[points,np.ones(len(points))].T).T[:,:3]
        self.assertLess(np.max(np.abs(direct-xyz)),1.e-8)
        self.assertAlmostEqual(np.linalg.det(np.array(m['rotation'])),1)

    def test_units_weights_and_scale(self):
        for i,r in enumerate(self.rows):
            r['weight']=.3+i
            r['source']=(np.asarray(r['source'])*.1/1.37).tolist()
        f,stats,_=fit.solve(self.rows,'cm',True)
        self.assertAlmostEqual(f['scaleCorrection'],1.37,8)
        self.assertLess(stats['control']['maxMm'],.00001)
        fixed,stats,warning=fit.solve(self.rows,'cm',False)
        self.assertEqual(fixed['scaleCorrection'],1.)
        self.assertGreater(stats['control']['maxMm'],1.)
        self.assertTrue(warning)

    def test_geographic_target(self):
        from coordinates import lonlat,from_local
        p=self.path/'wgs.csv'
        with p.open('w',encoding='utf8',newline='') as out:
            w=csv.writer(out)
            w.writerow(['id','role',*fit.KEYS])
            for r in self.rows:w.writerow([r['id'],r['role'],*r['source'],*lonlat(*from_local(*r['targetLocalM'],'su-yadi'))])
        rows=fit.load_marks(p,'wgs84','su-yadi')
        t,stats,w=fit.solve(rows,'mm')
        self.assertLess(stats['control']['maxMm'],.00001)

    def test_bad_inputs(self):
        with self.assertRaises(ValueError):fit.solve(self.rows[:2],'mm')
        rows=copy.deepcopy(self.rows)
        for x in rows:x['source'][0]*=-1
        with self.assertRaisesRegex(ValueError,'Reflection'):fit.solve(rows,'mm')
        for i,x in enumerate(rows):x['source']=[i,0.,0.]
        with self.assertRaisesRegex(ValueError,'Collinear'):fit.solve(rows,'mm')
        p=self.path/'bad.csv'
        p.write_text('id,role,sx,sy,sz,tx,ty,tz\nA,control,nan,0,0,1,2,3\n')
        with self.assertRaises(ValueError):fit.load_marks(p,'local','su-yadi')

    def test_check_tolerance_and_no_overwrite(self):
        root=fit.ROOT
        opt=Namespace(slot='su-yadi',new='Fail',max_mm=.2,description='synthetic',unit='mm',target='world',free_scale=False,
                      csv=self.marks,obj=self.dataset/'input'/'source.obj')
        try:
            fit.ROOT=self.path
            dst=self.path/'authoring/survey/Fail'
            with redirect_stdout(io.StringIO()),self.assertRaises(SystemExit):fit.run(opt)
            self.assertFalse((dst/'local.obj').exists())
            self.assertFalse(json.loads((dst/'alignment.json').read_text('utf8'))['accepted'])
            self.assertEqual(fit.digest(dst/'input/source.obj'),fit.digest(opt.obj))
            with self.assertRaises(FileExistsError):fit.run(opt)
        finally:fit.ROOT=root

    def test_obj_retains_order_and_normals(self):
        test=self.path/'in.obj';out=self.path/'converted.obj'
        test.write_bytes(b'mtllib orig.mtl\nv 30 62 4 1 .5 0\nv 30 90 0\nv 30 40 4\nvn 1 0 0\nvt 0 1\nf -3 -2 -1\n')
        before=fit.digest(test)
        m,_,_=fit.solve(self.rows,'mm')
        info=fit.aligned_obj(test,out,m)
        self.assertEqual(info['points'],3);self.assertEqual(info['faces'],1)
        self.assertEqual(fit.digest(test),before)
        lines=out.read_text().splitlines()
        self.assertTrue(lines[1].endswith('1 .5 0'))
        self.assertEqual(lines[-1],'f -3 -2 -1')
        normal=np.asarray(lines[4].split()[1:],float)
        np.testing.assert_allclose(normal,np.asarray(m['rotation'])[:,0])
        with self.assertRaises(FileExistsError):fit.aligned_obj(test,out,m)
if __name__=='__main__':unittest.main(verbosity=2)
