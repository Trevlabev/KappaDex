"""Compile-time host paths are not installed Windows runtime paths."""
import importlib.util
import pathlib
import unittest
spec=importlib.util.spec_from_file_location('kd_nsis_build',pathlib.Path(__file__).with_name('build.py'))
build=importlib.util.module_from_spec(spec);spec.loader.exec_module(build)
class PathContract(unittest.TestCase):
    def test_all_generated_inputs_and_output_have_native_absolute_paths(self):
        cases=[(pathlib.PureWindowsPath(r'D:\a\KappaDex Dev\installer\nsis'),'\\'),(pathlib.PurePosixPath('/tmp/KappaDex Dev/installer/nsis'),'/')]
        for root,sep in cases:
            a=build.host_path_definitions(root)
            self.assertEqual(set(a),{'KD_ICON','KD_WIZARD_BMP','KD_WIZARD_SMALL_BMP','KD_FILES_NSH','KD_DIRSCHECK_NSH','KD_REMOVE_NSH','KD_PAYLOAD_GLOB','KD_OUTPUT'})
            self.assertTrue(all(str(root) in value for value in a.values()))
            self.assertEqual(a['KD_FILES_NSH'],str(root/'build'/'files.nsh'))
            self.assertEqual(a['KD_PAYLOAD_GLOB'],str(root/'build'/'payload')+sep+'*')
            self.assertEqual(a['KD_OUTPUT'],str(root/build.OUT))
            if sep=='\\':self.assertTrue(all('/' not in value for value in a.values()))
    def test_script_and_generated_include_do_not_use_host_relative_paths(self):
        s=pathlib.Path(__file__).with_name('KappaDex.nsi').read_text()
        for path in ['KD_FILES_NSH','KD_DIRSCHECK_NSH','KD_REMOVE_NSH']:self.assertIn('!include "${'+path+'}"',s)
        self.assertIn('OutFile "${KD_OUTPUT}"',s)
        self.assertNotIn('!include "build/',s)
        self.assertEqual(build.payload_include_lines(),['  SetOutPath "$Work"','  File /r "${KD_PAYLOAD_GLOB}"'])
if __name__=='__main__':unittest.main()
