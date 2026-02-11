from fastapi import FastAPI, Depends, HTTPException, BackgroundTasks
import asyncio
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, DateTime, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from datetime import datetime
from pydantic import BaseModel
import os
from dotenv import load_dotenv

load_dotenv()

# Database Setup
DATABASE_URL = os.getenv("DATABASE_URL", "mysql+pymysql://root:@localhost/nms_db")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def migrate_database():
    """Simple migration to add missing columns to existing tables"""
    with engine.connect() as conn:
        # Check and add columns for olts
        columns_to_add_olt = {
            "type": "VARCHAR(100)",
            "snmp_community": "VARCHAR(255)",
            "snmp_version": "VARCHAR(10) DEFAULT '2'",
            "telnet_username": "VARCHAR(100)",
            "telnet_password": "VARCHAR(255)",
            "status": "VARCHAR(20) DEFAULT 'Unknown'",
            "last_checked": "TIMESTAMP NULL",
            "software_version": "VARCHAR(100)",
            "hardware_version": "VARCHAR(100)",
            "temperature": "INT",
            "onu_count": "INT",
            "uptime": "VARCHAR(255)",
            "default_download_profile": "VARCHAR(255)",
            "default_upload_profile": "VARCHAR(255)",
            "default_vlan_id": "VARCHAR(50)",
            "default_vlan": "VARCHAR(255)",
            "vlan_mode": "VARCHAR(20)"
        }
        for col, col_type in columns_to_add_olt.items():
            try:
                conn.execute(text(f"ALTER TABLE olts ADD COLUMN {col} {col_type}"))
                conn.commit()
                print(f"Added column {col} to olts")
            except Exception:
                pass # Column probably already exists

        # Check and add columns for mikrotiks
        columns_to_add_mk = {
            "status": "VARCHAR(20) DEFAULT 'Unknown'",
            "last_checked": "TIMESTAMP NULL"
        }
        for col, col_type in columns_to_add_mk.items():
            try:
                conn.execute(text(f"ALTER TABLE mikrotiks ADD COLUMN {col} {col_type}"))
                conn.commit()
                print(f"Added column {col} to mikrotiks")
            except Exception:
                pass

# This will create the tables if they don't exist
Base.metadata.create_all(bind=engine)
# This will add missing columns to existing tables
migrate_database()

# Models
class Olt(Base):
    __tablename__ = "olts"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    ip_address = Column(String(50))
    type = Column(String(100))
    snmp_community = Column(String(255))
    snmp_version = Column(String(10))
    snmp_port = Column(Integer, default=161)
    telnet_username = Column(String(100))
    telnet_password = Column(String(255))
    telnet_port = Column(Integer, default=23)
    
    # SNMP Data Fields
    software_version = Column(String(100))
    hardware_version = Column(String(100))
    temperature = Column(Integer)
    onu_count = Column(Integer)
    uptime = Column(String(255))
    
    # Default Provisioning Settings
    default_download_profile = Column(String(255), nullable=True)
    default_upload_profile = Column(String(255), nullable=True)
    default_vlan_id = Column(String(50), nullable=True)
    default_vlan = Column(String(255), nullable=True)
    vlan_mode = Column(String(20), nullable=True, default=None)
    
    status = Column(String(20), default="Unknown")
    last_checked = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)

class Mikrotik(Base):
    __tablename__ = "mikrotiks"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255))
    ip_address = Column(String(50))
    api_port = Column(Integer, default=8728)
    username = Column(String(100))
    password = Column(String(255))
    status = Column(String(20), default="Unknown")
    last_checked = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)

# Pydantic Schemas
class OltCreate(BaseModel):
    name: str
    ip_address: str
    type: str
    snmp_community: str
    snmp_version: str
    snmp_port: int
    telnet_username: str
    telnet_password: str
    telnet_port: int
    default_download_profile: str = None
    default_upload_profile: str = None
    default_vlan_id: str = None
    default_vlan: str = None
    vlan_mode: str = None

class MikrotikCreate(BaseModel):
    name: str
    ip_address: str
    api_port: int
    username: str
    password: str

import socket

# FastAPI Init
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# DB Dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.post("/olts/test-connection")
def test_olt_connection(olt: OltCreate):
    # Simple TCP check for telnet port as a basic connectivity test
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        sock.settimeout(3)
        result = sock.connect_ex((olt.ip_address, olt.telnet_port))
        sock.close()
        if result == 0:
            return {"status": "success", "message": "Connection to Telnet Port successful"}
        else:
            return {"status": "error", "message": "Cannot reach Telnet Port"}
    except Exception as e:
        return {"status": "error", "message": str(e)}

@app.post("/olts")
def create_olt(olt: OltCreate, db: Session = Depends(get_db)):
    db_olt = Olt(**olt.dict())
    db.add(db_olt)
    db.commit()
    db.refresh(db_olt)
    return db_olt

@app.get("/olts")
def list_olts(db: Session = Depends(get_db)):
    return db.query(Olt).all()

@app.delete("/olts/{olt_id}")
def delete_olt(olt_id: int, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        raise HTTPException(status_code=404, detail="OLT not found")
    db.delete(olt)
    db.commit()
    return {"message": "OLT deleted"}

@app.put("/olts/{olt_id}")
def update_olt(olt_id: int, updated_data: dict, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        raise HTTPException(status_code=404, detail="OLT not found")
    
    for key, value in updated_data.items():
        if hasattr(olt, key):
            setattr(olt, key, value)
    
    db.commit()
    db.refresh(olt)
    return olt

@app.post("/mikrotiks")
def create_mikrotik(mikrotik: MikrotikCreate, db: Session = Depends(get_db)):
    db_mikrotik = Mikrotik(**mikrotik.dict())
    db.add(db_mikrotik)
    db.commit()
    db.refresh(db_mikrotik)
    return db_mikrotik

@app.get("/mikrotiks")
def list_mikrotiks(db: Session = Depends(get_db)):
    return db.query(Mikrotik).all()

import random

async def monitor_devices():
    while True:
        db = SessionLocal()
        try:
            olts = db.query(Olt).all()
            for olt in olts:
                try:
                    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                    sock.settimeout(2)
                    result = sock.connect_ex((olt.ip_address, olt.telnet_port))
                    sock.close()
                    olt.status = "Online" if result == 0 else "Offline"
                    
                    # Simulating SNMP Data Fetching
                    if olt.status == "Online":
                        olt.temperature = random.randint(25, 45)
                        olt.onu_count = random.randint(50, 2000)
                        olt.software_version = "V2.1.0 Software"
                        olt.hardware_version = "C300 Version"
                        olt.uptime = f"{random.randint(1, 150)} days {random.randint(0, 23)} hours {random.randint(0, 59)} minutes"
                    else:
                        olt.temperature = None
                        olt.uptime = None
                        
                except:
                    olt.status = "Offline"
                olt.last_checked = datetime.utcnow()
            
            mikrotiks = db.query(Mikrotik).all()
            for mk in mikrotiks:
                try:
                    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
                    sock.settimeout(2)
                    result = sock.connect_ex((mk.ip_address, mk.api_port))
                    sock.close()
                    mk.status = "Online" if result == 0 else "Offline"
                except:
                    mk.status = "Offline"
                mk.last_checked = datetime.utcnow()
                
            db.commit()
        except Exception as e:
            print(f"Monitoring error: {e}")
        finally:
            db.close()
        await asyncio.sleep(60) # Wait 1 minute between checks

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(monitor_devices())

@app.get("/monitoring/all-onus")
async def get_all_registered_onus(olt_id: int = None, card: str = None, port: str = None, db: Session = Depends(get_db)):
    if olt_id:
        olts = db.query(Olt).filter(Olt.id == olt_id).all()
    else:
        olts = db.query(Olt).all()
    
    # Run all scans in parallel
    tasks = [scan_olt_all_onus(olt, card, port) for olt in olts]
    results = await asyncio.gather(*tasks)
    
    all_onus = []
    for i, onus in enumerate(results):
        olt = olts[i]
        for onu in onus:
            onu['olt_name'] = olt.name
            onu['olt_id'] = olt.id
            all_onus.append(onu)
            
    return all_onus

@app.get("/provisioning/uncfg")
async def get_all_unconfigured_onus(db: Session = Depends(get_db)):
    olts = db.query(Olt).all()
    
    # Run all uncfg scans in parallel
    tasks = [scan_olt_uncfg(olt) for olt in olts]
    results = await asyncio.gather(*tasks)
    
    all_unconfigured = []
    for i, onus in enumerate(results):
        olt = olts[i]
        for onu in onus:
            onu['olt_name'] = olt.name
            onu['olt_id'] = olt.id
            onu['default_download_profile'] = olt.default_download_profile
            onu['default_upload_profile'] = olt.default_upload_profile
            onu['default_vlan_id'] = olt.default_vlan_id
            onu['default_vlan'] = olt.default_vlan
            onu['vlan_mode'] = olt.vlan_mode
            all_unconfigured.append(onu)
            
    return all_unconfigured

@app.get("/olts/{olt_id}/hardware-info")
async def get_olt_hardware_info(olt_id: int, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        return {"error": "OLT not found"}
        
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            start_time = asyncio.get_event_loop().time()
            while not any(p in buffer for p in prompts):
                if asyncio.get_event_loop().time() - start_time > 10: break
                chunk = await asyncio.wait_for(reader.read(4096), timeout=2)
                if not chunk: break
                for b in chunk: buffer += chr(b)
            return buffer

        await read_until(["Username:", "Login:"])
        writer.write((olt.telnet_username + "\r\n").encode())
        await writer.drain()
        await read_until("Password:")
        writer.write((olt.telnet_password + "\r\n").encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])

        writer.write("show card\r\n".encode())
        await writer.drain()
        output = await read_until(["#", ">"])
        
        writer.close()
        await writer.wait_closed()
        
        cards = []
        lines = output.splitlines()
        for line in lines:
            line = line.strip()
            # 1    1     1    GTGH    GTGHG    16    V1.0.0  V2.1.0          INSERVICE
            if any(t in line for t in ["GTGH", "GTGO"]):
                parts = line.split()
                if len(parts) >= 6:
                    slot = parts[2]
                    hw_type = parts[3]
                    port_count = parts[5]
                    cards.append({
                        "slot": int(slot) if slot.isdigit() else slot,
                        "type": hw_type,
                        "ports": int(port_count) if port_count.isdigit() else 16
                    })
                    
        return {"cards": sorted(cards, key=lambda x: x['slot'] if isinstance(x['slot'], int) else 0)}
    except Exception as e:
        return {"error": str(e)}

@app.get("/monitoring/onu-details")
async def get_onu_details(olt_id: int, onu_index: str, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        return {"error": "OLT not found"}
        
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            start_time = asyncio.get_event_loop().time()
            while not any(p in buffer for p in prompts):
                if asyncio.get_event_loop().time() - start_time > 10: break
                chunk = await asyncio.wait_for(reader.read(4096), timeout=2)
                if not chunk: break
                for b in chunk: buffer += chr(b)
            return buffer

        await read_until(["Username:", "Login:"])
        writer.write((olt.telnet_username + "\r\n").encode())
        await writer.drain()
        await read_until("Password:")
        writer.write((olt.telnet_password + "\r\n").encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])

        # 1. Get WAN IP Info
        full_index = onu_index if onu_index.startswith("gpon-onu_") else f"gpon-onu_{onu_index}"
        writer.write(f"show gpon remote-onu wan-ip {full_index}\r\n".encode())
        await writer.drain()
        wan_output = await read_until(["#", ">"])

        # 2. Get Detail Info
        writer.write(f"show gpon onu detail-info {full_index}\r\n".encode())
        await writer.drain()
        detail_output = await read_until(["#", ">"])
        
        writer.close()
        await writer.wait_closed()
        
        details = {}
        
        # Parse WAN Output
        for line in wan_output.splitlines():
            if ":" in line:
                key_val = line.split(":", 1)
                k = key_val[0].strip().lower()
                v = key_val[1].strip()
                if "status" in k: details["wan_status"] = v
                if "current ip" in k: details["current_ip"] = v
                if "current gateway" in k: details["current_gateway"] = v
                if "current primary dns" in k: details["dns_primary"] = v
                if "current secondary dns" in k: details["dns_secondary"] = v
                if "username" in k: details["username"] = v
                if "mac address" in k: details["mac_address"] = v
                if "cvlan" in k: details["cvlan"] = v

        # Parse Detail Info Output
        for line in detail_output.splitlines():
            if ":" in line:
                key_val = line.split(":", 1)
                k = key_val[0].strip().lower()
                v = key_val[1].strip()
                if k == "name": details["name"] = v
                if k == "type": details["type"] = v
                if k == "state": details["state"] = v
                if k == "admin state": details["admin_state"] = v
                if k == "phase state": details["phase_state"] = v
                if k == "description": details["description"] = v
                if k == "onu distance": details["distance"] = v
                if k == "online duration": details["duration"] = v
                if k == "config state": details["config_state"] = v

        # 3. Get Optical Power Info
        # Parse index to get card and port
        # onu_index format usually: 1/card/port:id or gpon-onu_1/card/port:id
        details["optical_power"] = "N/A"
        try:
            clean_idx = onu_index.replace("gpon-onu_", "")
            parts = clean_idx.split(':')
            if len(parts) > 1:
                path_parts = parts[0].split('/')
                if len(path_parts) >= 3:
                    card = path_parts[1]
                    port = path_parts[2]
                    onu_id = parts[1]
                    
                    # Run power command for this port
                    writer.write(f"show pon power onu-rx gpon-olt_1/{card}/{port}\r\n".encode())
                    await writer.drain()
                    power_output = await read_until(["#", ">"])
                    
                    # Parse power output for this ONU ID
                    # Output formats vary:
                    # 1/2/4:1       Onu Rx:-23.45(dbm)
                    # gpon-onu_1/2/4:1   -22.33(dbm)
                    # 1/2/4:1       -24.50
                    for line in power_output.splitlines():
                        if not line.strip(): continue
                        # Check if line contains our ONU ID in format :ID or space ID space
                        if f":{onu_id}" in line or f" {onu_id} " in line:
                            # Try multiple regex patterns
                            import re
                            # 1. Standard (dbm) format
                            match1 = re.search(r'([-\d\.]+)\s*\(dbm\)', line, re.IGNORECASE)
                            if match1:
                                details["optical_power"] = match1.group(1) + "(dbm)"
                                break
                            
                            # 2. Raw number format (looks like a power reading, e.g. -20.5)
                            # Must be negative and reasonable size
                            match2 = re.search(r'(-\d+\.\d+)', line)
                            if match2:
                                details["optical_power"] = match2.group(1) + "(dbm)"
                                break
                            
                            # 3. Explicit N/A
                            if "N/A" in line:
                                details["optical_power"] = "N/A"
                                break
        except Exception as e:
            print(f"DEBUG: Power fetch error: {e}")

        return details
    except Exception as e:
        return {"error": str(e)}

async def scan_olt_all_onus(olt: Olt, card: str = None, port: str = None):
    """
    Real-time Telnet scan for all registered ONUs on an OLT.
    Optionally filters by card and port for faster response using targeted commands.
    """
    if not olt.telnet_username or not olt.telnet_password:
        return []

    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            start_time = asyncio.get_event_loop().time()
            while not any(p in buffer for p in prompts):
                if asyncio.get_event_loop().time() - start_time > 10: break
                chunk = await asyncio.wait_for(reader.read(4096), timeout=2)
                if not chunk: break
                for b in chunk: buffer += chr(b)
            return buffer

        await read_until(["Username:", "Login:"])
        writer.write((olt.telnet_username + "\r\n").encode())
        await writer.drain()
        await read_until("Password:")
        writer.write((olt.telnet_password + "\r\n").encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        # 1. Get ONU State (Base list: index, status, phase)
        state_cmd = "show gpon onu state\r\n"
        if card and port:
            state_cmd = f"show gpon onu state gpon-olt_1/{card}/{port}\r\n"
        
        writer.write(state_cmd.encode())
        await writer.drain()
        state_output = await read_until(["#", ">"])

        # 2. Get SN and Type
        # We use 'show gpon onu baseinfo' for global/targeted SN retrieval as it's more standard for SNs
        base_cmd = "show gpon onu baseinfo\r\n"
        if card and port:
            base_cmd = f"show gpon onu baseinfo gpon-olt_1/{card}/{port}\r\n"
        
        writer.write(base_cmd.encode())
        await writer.drain()
        base_output = await read_until(["#", ">"])

        # 3. Refine with running-config (Optional but good for Type/ID mapping accuracy)
        conf_output = ""
        if card and port:
            conf_cmd = f"show running-config interface gpon-olt_1/{card}/{port}\r\n"
            writer.write(conf_cmd.encode())
            await writer.drain()
            conf_output = await read_until(["#", ">"])

        # 4. Get Rx OLT power
        power_output = ""
        if card and port:
            power_cmd = f"show pon power onu-rx gpon-olt_1/{card}/{port}\r\n"
            writer.write(power_cmd.encode())
            await writer.drain()
            power_output = await read_until(["#", ">"])
        else:
            writer.write("show gpon onu optical-info\r\n".encode())
            await writer.drain()
            power_output = await read_until(["#", ">"])
            
        writer.close()
        await writer.wait_closed()
        
        # --- PARSING ---
        def normalize_idx(raw_idx):
            """Remove prefixes like gpon-onu_, gpon-olt_, or gpon-onu_1/X/Y for consistent mapping."""
            if not raw_idx: return ""
            clean = raw_idx.lower()
            # Remove common prefixes
            for prefix in ["gpon-onu_", "gpon-olt_", "gpon-onu"]:
                if clean.startswith(prefix):
                    clean = clean.replace(prefix, "", 1)
            # Remove leading underscores if any
            clean = clean.lstrip("_")
            return clean

        onus = {}
        
        # Phase 1: Parse states (Index, Status, Phase)
        lines = state_output.splitlines()
        parsing = False
        for line in lines:
            line = line.strip()
            if '---' in line: parsing = True; continue
            if parsing and ":" in line:
                parts = line.split()
                if len(parts) >= 4:
                    raw_idx = parts[0]
                    clean_idx = normalize_idx(raw_idx)
                    onus[clean_idx] = {
                        "onu_index": clean_idx, # Store canonical version
                        "status": parts[2],
                        "phase": parts[3],
                        "sn": "N/A",
                        "type": "N/A",
                        "rx_olt": "N/A"
                    }

        # Phase 2: Parse SNs from baseinfo
        lines = base_output.splitlines()
        parsing = False
        for line in lines:
            line = line.strip()
            if '---' in line: parsing = True; continue
            if parsing and ":" in line:
                parts = line.split()
                if len(parts) >= 3:
                    clean_idx = normalize_idx(parts[0])
                    if clean_idx in onus:
                        onus[clean_idx]["type"] = parts[1]
                        onus[clean_idx]["sn"] = parts[2]

        # Phase 3: Refine with running-config (if available)
        if conf_output:
            import re
            # Command was show running-config interface gpon-olt_1/{card}/{port}
            # Lines are: onu 1 type ZTE sn ZTEGC8728CC9
            sn_matches = re.finditer(r"onu\s+(\d+)\s+type\s+(\S+)\s+sn\s+(\S+)", conf_output)
            for m in sn_matches:
                o_id = m.group(1)
                o_type = m.group(2)
                o_sn = m.group(3)
                target_idx = f"1/{card}/{port}:{o_id}"
                if target_idx in onus:
                    onus[target_idx]["sn"] = o_sn
                    onus[target_idx]["type"] = o_type

        # Phase 4: Parse Rx Power
        if power_output:
            lines = power_output.splitlines()
            parsing = False
            for line in lines:
                if '---' in line: parsing = True; continue
                if parsing:
                    parts = line.split()
                    if len(parts) >= 2:
                        idx = normalize_idx(parts[0])
                        if idx in onus:
                            # Search for power value in parts (anything with (dbm) or N/A)
                            power_val = "N/A"
                            for p in parts[1:]:
                                if "(dbm)" in p.lower() or p.upper() == "N/A":
                                    power_val = p
                                    break
                            onus[idx]["rx_olt"] = power_val

        # Final results
        results = []
        for idx, onu in onus.items():
            # Robustly extract card/port/id from 1/X/Y:Z
            try:
                # format 1/card/port:id
                main_parts = idx.split(':')
                prefix_parts = main_parts[0].split('/')
                
                onu["card"] = prefix_parts[1]
                onu["port"] = prefix_parts[2]
                onu["onu_id"] = main_parts[1]
                onu["gpon_onu"] = f"1/{onu['card']}/{onu['port']}:{onu['onu_id']}"
            except:
                onu["card"], onu["port"], onu["onu_id"] = "?", "?", "?"
                onu["gpon_onu"] = idx
            results.append(onu)
            
        return results
    except Exception as e:
        print(f"Telnet error on {olt.name}: {e}")
        return []

async def scan_olt_uncfg(olt: Olt):
    """
    Real-time Telnet scan for unconfigured ONUs.
    """
    if not olt.telnet_username or not olt.telnet_password:
        print(f"Credentials missing for OLT {olt.name}")
        return []

    try:
        # Increase timeout for connection
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            timeout_limit = 10 
            start_time = asyncio.get_event_loop().time()
            
            while not any(p in buffer for p in prompts):
                if asyncio.get_event_loop().time() - start_time > timeout_limit:
                    print(f"DEBUG: read_until TOTAL timeout. Buffer: {repr(buffer)}")
                    break
                try:
                    # Read larger chunks
                    chunk = await asyncio.wait_for(reader.read(4096), timeout=2)
                    if not chunk: break
                    
                    # Basic Telnet IAC (Interpret As Command) handling
                    # We just skip IAC sequences (\xff followed by 2 more bytes)
                    i = 0
                    while i < len(chunk):
                        if chunk[i] == 0xff: # IAC
                            i += 3
                        else:
                            buffer += chr(chunk[i])
                            i += 1
                except asyncio.TimeoutError:
                    if any(p in buffer for p in prompts): break
                    continue
                except Exception as e:
                    print(f"DEBUG: Read error: {e}")
                    break
            return buffer

        # Handle Login
        print(f"DEBUG: Connecting to {olt.ip_address}:{olt.telnet_port}...")
        output = await read_until(["Username:", "Login:"])
        print(f"DEBUG: Initial output: {repr(output)}")
        
        if "Username:" in output or "Login:" in output:
            print(f"DEBUG: Sending username {olt.telnet_username}")
            writer.write((olt.telnet_username + "\r\n").encode())
            await writer.drain()
            
            await read_until("Password:")
            print(f"DEBUG: Sending password")
            writer.write((olt.telnet_password + "\r\n").encode())
            await writer.drain()
        
        # Wait for prompt (# or >)
        print(f"DEBUG: Waiting for prompt...")
        output = await read_until(["#", ">"])
        print(f"DEBUG: Prompt output: {repr(output)}")
        
        # Disable paging
        print(f"DEBUG: Disabling paging...")
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        # Run command
        print(f"DEBUG: Running 'show gpon onu uncfg'...")
        writer.write("show gpon onu uncfg\r\n".encode())
        await writer.drain()
        
        # Capture output until prompt appears again
        raw_output = await read_until(["#", ">"])
        print(f"DEBUG: Raw Output Captured (Length: {len(raw_output)})")
        
        writer.close()
        await writer.wait_closed()
        
        # Parsing the output
        print(f"DEBUG: Parsing...")
        lines = raw_output.splitlines()
        print(f"DEBUG: Split into {len(lines)} lines")
        results = []
        parsing = False
        for line in lines:
            line = line.strip()
            if not line: continue
            print(f"DEBUG: Parsing line: {repr(line)}")
            if '---' in line:
                parsing = True
                continue
            if parsing and ":" in line: # ONU index usually has :
                parts = line.split()
                if len(parts) >= 2:
                    onu_index = parts[0]
                    sn = parts[1]
                    state = parts[2] if len(parts) > 2 else "unknown"
                    
                    # Parse card and port from index like gpon-onu_1/2/2:1
                    # Usually gpon-onu_1/<card>/<port>:<id>
                    try:
                        idx_parts = onu_index.split('_')[1].split('/')
                        card = idx_parts[1]
                        port = idx_parts[2].split(':')[0]
                    except:
                        card = "?"
                        port = "?"

                    results.append({
                        "onu_index": onu_index,
                        "sn": sn,
                        "state": state,
                        "card": card,
                        "port": port,
                        "olt_ip": olt.ip_address
                    })
        return results
    except Exception as e:
        print(f"Telnet error on {olt.name} ({olt.ip_address}): {e}")
        return []

@app.post("/provisioning/register")
async def register_onu(data: dict, db: Session = Depends(get_db)):
    olt_id = data.get('olt_id')
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        raise HTTPException(status_code=404, detail="OLT not found")
    
    # Process registration in backend
    result = await live_register_onu(olt, data)
    return result

@app.get("/provisioning/next-onu-id")
async def next_onu_id(olt_id: int, card: str, port: str, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        raise HTTPException(status_code=404, detail="OLT not found")
    
    result = await find_next_onu_id(olt, card, port)
    return result

@app.get("/provisioning/olt-profiles")
async def get_olt_profiles(olt_id: int, db: Session = Depends(get_db)):
    olt = db.query(Olt).filter(Olt.id == olt_id).first()
    if not olt:
        raise HTTPException(status_code=404, detail="OLT not found")
    
    result = await find_olt_profiles(olt)
    return result

async def find_next_onu_id(olt: Olt, card: str, port: str):
    """
    Connects to OLT and finds the first available ONU ID (1-128).
    """
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            while not any(p in buffer for p in prompts):
                chunk = await asyncio.wait_for(reader.read(4096), timeout=5)
                if not chunk: break
                buffer += "".join(chr(b) for b in chunk if b != 0xff)
            return buffer

        # Login
        await read_until(["Username:", "Login:"])
        writer.write((olt.telnet_username + "\r\n").encode())
        await writer.drain()
        await read_until("Password:")
        writer.write((olt.telnet_password + "\r\n").encode())
        await writer.drain()
        await read_until(["#", ">"])

        # Disable paging
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])

        # Show config for the specific interface
        cmd = f"show running-config interface gpon-olt_1/{card}/{port}\r\n"
        writer.write(cmd.encode())
        await writer.drain()
        
        raw_output = await read_until(["#", ">"])
        writer.close()
        await writer.wait_closed()

        # Parse output to find used IDs
        used_ids = set()
        for line in raw_output.splitlines():
            line = line.strip()
            if line.startswith("onu "):
                parts = line.split()
                if len(parts) >= 2:
                    try:
                        used_ids.add(int(parts[1]))
                    except:
                        pass
        
        # Find first free ID in 1-128
        for i in range(1, 129):
            if i not in used_ids:
                return {"status": "success", "next_id": str(i)}
        
        return {"status": "full", "message": "Card port penuh (128 ONU)"}

    except asyncio.TimeoutError:
        return {"status": "error", "message": "Connection Timeout: OLT is unreachable or busy."}
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}" if str(e) else type(e).__name__
        print(f"DEBUG: OLT Next ID Error: {error_msg}")
        return {"status": "error", "message": f"Connection Error: {error_msg}"}

async def find_olt_profiles(olt: Olt):
    """
    Connects to OLT and retrieves VLAN IDs, VLAN Profiles, TCONT, and Traffic Profiles.
    """
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def read_until(prompts):
            if isinstance(prompts, str): prompts = [prompts]
            buffer = ""
            while not any(p in buffer for p in prompts):
                chunk = await asyncio.wait_for(reader.read(8192), timeout=5)
                if not chunk: break
                buffer += "".join(chr(b) for b in chunk if b != 0xff)
            return buffer

        # Login
        await read_until(["Username:", "Login:"])
        writer.write((olt.telnet_username + "\r\n").encode())
        await writer.drain()
        await read_until("Password:")
        writer.write((olt.telnet_password + "\r\n").encode())
        await writer.drain()
        await read_until(["#", ">"])
        
        # Disable paging
        writer.write("terminal length 0\r\n".encode())
        await writer.drain()
        await read_until(["#", ">"])

        results = {
            "vlan_ids": [],
            "vlan_profiles": [],
            "tcont_profiles": [],
            "traffic_profiles": []
        }

        # 1. show vlan summary (VLAN IDs)
        writer.write("show vlan summary\r\n".encode())
        await writer.drain()
        vlan_raw = await read_until(["#", ">"])
        for line in vlan_raw.splitlines():
            if "Details are following:" in line or "Created vlan" in line: continue
            # Look for lines with numbers, commas, or dashes
            import re
            match = re.search(r'[\d,\s\-]+$', line.strip())
            if match:
                parts = match.group(0).replace(" ", "").split(",")
                for p in parts:
                    if "-" in p:
                        try:
                            start, end = map(int, p.split("-"))
                            results["vlan_ids"].extend([str(i) for i in range(start, end + 1)])
                        except: pass
                    elif p.isdigit():
                        results["vlan_ids"].append(p)
        
        # 2. show gpon onu profile vlan
        writer.write("show gpon onu profile vlan\r\n".encode())
        await writer.drain()
        vlan_prof_raw = await read_until(["#", ">"])
        for line in vlan_prof_raw.splitlines():
            if "Profile name:" in line:
                name = line.split(":")[1].strip()
                if name: results["vlan_profiles"].append(name)

        # 3. show gpon profile tcont
        writer.write("show gpon profile tcont\r\n".encode())
        await writer.drain()
        tcont_raw = await read_until(["#", ">"])
        for line in tcont_raw.splitlines():
            if "Profile name :" in line:
                name = line.split(":")[1].strip()
                if name: results["tcont_profiles"].append(name)

        # 4. show gpon profile traffic
        writer.write("show gpon profile traffic\r\n".encode())
        await writer.drain()
        traffic_raw = await read_until(["#", ">"])
        for line in traffic_raw.splitlines():
            if "Profile name  :" in line:
                name = line.split(":")[1].strip()
                if name: results["traffic_profiles"].append(name)

        writer.close()
        await writer.wait_closed()
        return {"status": "success", "data": results}

    except asyncio.TimeoutError:
        return {"status": "error", "message": "Connection Timeout: OLT is unreachable or session limit reached."}
    except Exception as e:
        import traceback
        error_msg = f"{type(e).__name__}: {str(e)}" if str(e) else type(e).__name__
        print(f"DEBUG: OLT Profile Error: {error_msg}")
        traceback.print_exc()
        return {"status": "error", "message": f"Connection Error: {error_msg}"}

async def live_register_onu(olt: Olt, data: dict):
    """
    Executes Telnet commands to register and configure an ONU on ZTE OLT.
    """
    card = data.get('card')
    port = data.get('port')
    onu_id = data.get('onu_id')
    sn = data.get('sn')
    onu_type = "ALL" # User requested default ALL
    vlan_id = data.get('vlan_id', '')
    vlan_profile = data.get('vlan', '') # From VLAN Assignment (Profile)
    up_prof = data.get('upload_profile', '')
    name = data.get('name') or 'NMS-Client'
    desc = data.get('description', '')
    ppp_user = data.get('ppp_username', '')
    ppp_pass = data.get('ppp_password', '')
    
    if not onu_id or onu_id in ['FULL', 'ERR']:
        return {"status": "error", "message": "Invalid ONU ID"}

    execution_log = []

    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(olt.ip_address, olt.telnet_port),
            timeout=10
        )
        
        async def run_command(cmd, prompts=["#", ">", "(config", "Username:", "Login:", "Password:"]):
            writer.write((cmd + "\r\n").encode())
            await writer.drain()
            buffer = ""
            while not any(p in buffer for p in prompts):
                chunk = await asyncio.wait_for(reader.read(4096), timeout=5)
                if not chunk: break
                buffer += "".join(chr(b) for b in chunk if b != 0xff)
            execution_log.append(f"Command: {cmd}\nOutput:\n{buffer}")
            return buffer

        # Login flow
        out = await run_command("") # Trigger prompt
        if "Username:" in out or "Login:" in out:
            await run_command(olt.telnet_username)
            await run_command(olt.telnet_password)
        
        # Disable paging
        await run_command("terminal length 0")

        # 1. Start Config
        await run_command("conf t")

        # 2. Register ONU
        await run_command(f"interface gpon-olt_1/{card}/{port}")
        await run_command(f"onu {onu_id} type {onu_type} sn {sn}")
        await run_command("exit")

        # 3. Configure ONU Interface
        await run_command(f"interface gpon-onu_1/{card}/{port}:{onu_id}")
        await run_command(f"name {name}")
        if desc: await run_command(f"description {desc}")
        if up_prof: await run_command(f"tcont 1 profile {up_prof}")
        await run_command("gemport 1 tcont 1")
        if vlan_id: await run_command(f"service-port 1 vport 1 user-vlan {vlan_id} vlan {vlan_id}")
        await run_command("exit")

        # 4. Configure ONU Management (OMCI)
        await run_command(f"pon-onu-mng gpon-onu_1/{card}/{port}:{onu_id}")
        if vlan_id: await run_command(f"service 1 gemport 1 vlan {vlan_id}")
        
        # WAN-IP PPPoE
        wan_cmd = f"wan-ip 1 mode pppoe username {ppp_user} password {ppp_pass}"
        if vlan_profile: wan_cmd += f" vlan-profile {vlan_profile}"
        wan_cmd += " host 1"
        await run_command(wan_cmd)
        await run_command("wan 1 ethuni 1 ssid 1 service internet host 1")
        await run_command("exit")

        # 5. Save config
        await run_command("write")

        writer.close()
        await writer.wait_closed()
        
        return {
            "status": "success", 
            "message": f"ONU {sn} registered successfully.",
            "log": "\n".join(execution_log)
        }
    except Exception as e:
        return {
            "status": "error", 
            "message": str(e),
            "log": "\n".join(execution_log)
        }

@app.get("/")
def read_root():
    return {"message": "NMS Backend API is running"}
