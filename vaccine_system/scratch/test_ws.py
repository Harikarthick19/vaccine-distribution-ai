import websocket
import json
import time

ws_url = "ws://localhost:8000/ws/live-updates"

def test_ws():
    try:
        ws = websocket.create_connection(ws_url)
        print("Connected!")
        for _ in range(3):
            result = ws.recv()
            print(f"Received: {result}")
        ws.close()
        print("Success")
    except Exception as e:
        print(f"Failed: {e}")

if __name__ == "__main__":
    test_ws()
