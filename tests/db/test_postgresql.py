import unittest
from tests.test_utils import *

class TestPostgreSQL(unittest.TestCase):

    def test_can_connect(self):
        version = get_rest_call(self, BASE + 'manage/version')
        self.assertTrue(version['version'][0].startswith('PostgreSQL'))