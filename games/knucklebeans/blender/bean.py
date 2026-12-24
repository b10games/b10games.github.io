"""The Bean and its basic animations -> assets/bean.glb"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib'))
from kb import *; import beanbody
rig = Rig(beanbody.BONES, 'bean_rig'); beanbody.body(rig)
export('bean')
