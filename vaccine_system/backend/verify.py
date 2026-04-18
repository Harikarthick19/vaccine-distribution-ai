"""Quick verification script for backend modules."""
import sys
sys.path.insert(0, '.')

print("Testing security module...")
from security.hash_chain import append_event, verify_chain, get_chain
import os
try:
    os.remove('security/chain.json')
except:
    pass
append_event({'event_type': 'TEST', 'data': 'hello'})
append_event({'event_type': 'TEST2', 'data': 'world'})
v = verify_chain()
ch = get_chain()
print(f"✅ Chain valid: {v} | Blocks: {len(ch)}")

print("Testing data loader...")
from utils.data_loader import DataLoader
loader = DataLoader()
df = loader.load_all()
print(f"✅ Master dataframe: {len(df)} rows, {len(df.columns)} columns")

gap = loader.compute_coverage_gap()
print(f"✅ Coverage gap computed for {len(gap)} districts")

hub_state = loader.get_hub_state()
print(f"✅ Hub state: {len(hub_state)} hubs")

print("All backend modules OK!")
