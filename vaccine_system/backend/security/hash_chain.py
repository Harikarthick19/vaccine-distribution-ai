"""
Tamper-proof hash-chain ledger for logistics event logging.
Provides append-only audit trail using SHA-256 chaining.
"""

import json
import hashlib
import datetime
from pathlib import Path
from typing import Dict, List

SECURITY_DIR = Path(__file__).parent
CHAIN_FILE = SECURITY_DIR / "chain.json"


def _load_chain() -> List[Dict]:
    """Load the existing chain from disk."""
    if not CHAIN_FILE.exists():
        return []
    try:
        with open(CHAIN_FILE, "r") as f:
            return json.load(f)
    except (json.JSONDecodeError, IOError):
        return []


def _save_chain(chain: List[Dict]) -> None:
    """Persist the chain to disk."""
    CHAIN_FILE.parent.mkdir(parents=True, exist_ok=True)
    with open(CHAIN_FILE, "w") as f:
        json.dump(chain, f, indent=2, default=str)


def _compute_hash(previous_hash: str, event_data: str, timestamp: str) -> str:
    """
    Compute SHA-256 hash for a chain block.

    Args:
        previous_hash: Hash of the preceding block.
        event_data: JSON-serialized event data string.
        timestamp: ISO timestamp string.

    Returns:
        str: Hexadecimal SHA-256 hash.
    """
    content = f"{previous_hash}{event_data}{timestamp}"
    return hashlib.sha256(content.encode("utf-8")).hexdigest()


def append_event(event_dict: Dict) -> Dict:
    """
    Append a new event to the hash chain.

    Computes SHA-256 of (previous_hash + event_data + timestamp)
    and appends the block to chain.json.

    Args:
        event_dict: Dictionary describing the logistics event.

    Returns:
        dict: The new chain block with hash.
    """
    chain = _load_chain()
    timestamp = datetime.datetime.utcnow().isoformat() + "Z"
    previous_hash = chain[-1]["hash"] if chain else "0" * 64
    event_data = json.dumps(event_dict, sort_keys=True, default=str)
    block_hash = _compute_hash(previous_hash, event_data, timestamp)

    block = {
        "index": len(chain),
        "timestamp": timestamp,
        "event_type": event_dict.get("event_type", "GENERIC"),
        "event_data": event_dict,
        "previous_hash": previous_hash,
        "hash": block_hash
    }

    chain.append(block)
    _save_chain(chain)
    return block


def verify_chain() -> bool:
    """
    Verify the integrity of the entire hash chain.

    Rehashes every block and checks for tampering.

    Returns:
        bool: True if the chain is valid, False if tampered.
    """
    chain = _load_chain()
    if not chain:
        return True

    for i, block in enumerate(chain):
        expected_previous = chain[i - 1]["hash"] if i > 0 else "0" * 64

        if block["previous_hash"] != expected_previous:
            return False

        event_data = json.dumps(block["event_data"], sort_keys=True, default=str)
        recomputed = _compute_hash(block["previous_hash"], event_data, block["timestamp"])
        if recomputed != block["hash"]:
            return False

    return True


def get_chain() -> List[Dict]:
    """
    Return all chain events with their hashes.

    Returns:
        list: All blocks in the chain with index, timestamp, event_type, hash, valid fields.
    """
    chain = _load_chain()
    result = []
    for i, block in enumerate(chain):
        expected_previous = chain[i - 1]["hash"] if i > 0 else "0" * 64
        event_data = json.dumps(block["event_data"], sort_keys=True, default=str)
        recomputed = _compute_hash(block["previous_hash"], event_data, block["timestamp"])
        valid = recomputed == block["hash"] and block["previous_hash"] == expected_previous
        result.append({
            "index": block["index"],
            "timestamp": block["timestamp"],
            "event_type": block["event_type"],
            "event_data": block["event_data"],
            "hash": block["hash"][:16] + "...",  # Truncated for display
            "full_hash": block["hash"],
            "valid": valid
        })
    return result


def log_supply_restocked(hub_id: str, vaccine_type: str, doses: int) -> Dict:
    """Log a supply restock event to the chain."""
    return append_event({
        "event_type": "SUPPLY_RESTOCKED",
        "hub_id": hub_id,
        "vaccine_type": vaccine_type,
        "doses": doses
    })


def log_doses_dispatched(hub_id: str, district: str, vaccine_type: str, doses: int) -> Dict:
    """Log a dose dispatch event to the chain."""
    return append_event({
        "event_type": "DOSES_DISPATCHED",
        "hub_id": hub_id,
        "destination_district": district,
        "vaccine_type": vaccine_type,
        "doses": doses
    })


def log_temperature_breach(hub_id: str, temperature: float) -> Dict:
    """Log a cold chain temperature breach event to the chain."""
    return append_event({
        "event_type": "TEMPERATURE_BREACH",
        "hub_id": hub_id,
        "temperature_celsius": temperature,
        "threshold": 8.0
    })


def log_record_accessed(record_id: str, role: str, action: str) -> Dict:
    """Log a patient record access event to the chain."""
    return append_event({
        "event_type": "RECORD_ACCESSED",
        "record_id": record_id,
        "role": role,
        "action": action
    })
