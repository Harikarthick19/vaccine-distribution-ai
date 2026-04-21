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


def append_event(event_dict: Dict, user_id: str = "SYSTEM", role: str = "SYSTEM") -> Dict:
    """
    Append a new event to the hash chain.

    Computes SHA-256 of (previous_hash + event_data + timestamp + user_id)
    and appends the block to chain.json.

    Args:
        event_dict: Dictionary describing the logistics event.
        user_id: Email or ID of the user performing the action.
        role: Role of the user.

    Returns:
        dict: The new chain block with hash.
    """
    chain = _load_chain()
    timestamp = datetime.datetime.utcnow().isoformat() + "Z"
    previous_hash = chain[-1]["hash"] if chain else "0" * 64
    event_data = json.dumps(event_dict, sort_keys=True, default=str)
    
    # Include user identity in the hash content
    content = f"{previous_hash}{event_data}{timestamp}{user_id}{role}"
    block_hash = hashlib.sha256(content.encode("utf-8")).hexdigest()

    block = {
        "index": len(chain),
        "timestamp": timestamp,
        "event_type": event_dict.get("event_type", "GENERIC"),
        "event_data": event_dict,
        "user_id": user_id,
        "role": role,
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


def log_supply_restocked(hub_id: str, vaccine_type: str, doses: int, user_id: str = "SYSTEM", role: str = "SYSTEM") -> Dict:
    """Log a supply restock event to the chain."""
    return append_event({
        "event_type": "SUPPLY_RESTOCKED",
        "hub_id": hub_id,
        "vaccine_type": vaccine_type,
        "doses": doses
    }, user_id=user_id, role=role)


def log_doses_dispatched(hub_id: str, district: str, vaccine_type: str, doses: int, user_id: str = "SYSTEM", role: str = "SYSTEM") -> Dict:
    """Log a dose dispatch event to the chain."""
    return append_event({
        "event_type": "DOSES_DISPATCHED",
        "hub_id": hub_id,
        "destination_district": district,
        "vaccine_type": vaccine_type,
        "doses": doses
    }, user_id=user_id, role=role)


def log_temperature_breach(hub_id: str, temperature: float) -> Dict:
    """Log a cold chain temperature breach event to the chain."""
    return append_event({
        "event_type": "TEMPERATURE_BREACH",
        "hub_id": hub_id,
        "temperature_celsius": temperature,
        "threshold": 8.0
    })


def log_record_accessed(record_id: str, role: str, action: str, user_id: str = "SYSTEM") -> Dict:
    """Log a patient record access event to the chain."""
    return append_event({
        "event_type": "RECORD_ACCESSED",
        "record_id": record_id,
        "role": role,
        "action": action
    }, user_id=user_id, role=role)


def log_anomaly_detected(hub_id: str, vaccine_type: str, anomaly_score: float,
                         detected_by: str, severity: str) -> Dict:
    """Log an anomaly detection event (Isolation Forest / Autoencoder) to the chain."""
    return append_event({
        "event_type": "ANOMALY_DETECTED",
        "hub_id": hub_id,
        "vaccine_type": vaccine_type,
        "anomaly_score": round(anomaly_score, 4),
        "detected_by": detected_by,
        "severity": severity
    })


def log_redistribution(from_hub: str, to_hub: str, doses: int,
                       vaccine_type: str, reason: str = "FEFO redistribution", user_id: str = "SYSTEM", role: str = "SYSTEM") -> Dict:
    """Log a cross-hub vaccine redistribution event to the chain."""
    return append_event({
        "event_type": "STOCK_REDISTRIBUTED",
        "from_hub": from_hub,
        "to_hub": to_hub,
        "doses": doses,
        "vaccine_type": vaccine_type,
        "reason": reason
    }, user_id=user_id, role=role)


def log_patient_reminder(patient_id: str, district: str,
                         vaccine_due: str, overdue_days: int) -> Dict:
    """Log a patient vaccination reminder event to the chain."""
    return append_event({
        "event_type": "PATIENT_REMINDER_SENT",
        "patient_id": patient_id,
        "district": district,
        "vaccine_due": vaccine_due,
        "overdue_days": overdue_days
    })
