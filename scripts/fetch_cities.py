"""Download each city's public building energy data and write compact search files.

Run once a year (or whenever a city publishes new data):
    python3 scripts/fetch_cities.py
Writes public/data/cities/<city>.json as {"source","url","asOf","cols","rows"}.
Each row: [name, address, zip, type, sqft, kwh, therms, oil_gal, steam_kbtu, year, energy_star, extra, lat, lon, area]
"""
import csv, io, json, os, sys, time, urllib.request, urllib.parse

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'cities')
COLS = ['name', 'address', 'zip', 'type', 'sqft', 'kwh', 'therms', 'oilGal', 'steamKbtu', 'year', 'star', 'extra', 'lat', 'lon', 'area']
KWH, THERM, OIL = 3.412, 100.0, 138.5


def get(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'CivicEnergy/1.0'}), timeout=300) as r:
                return r.read()
        except Exception as e:  # noqa
            if i == tries - 1: raise
            time.sleep(3)


def num(v):
    try:
        x = float(str(v).replace(',', ''))
        return x if x == x and x not in (float('inf'), float('-inf')) else 0.0
    except Exception:
        return 0.0


def clean(s):
    return ' '.join(str(s or '').split()).strip()


def title(s):
    s = clean(s)
    return s.title() if s.isupper() or s.islower() else s


def keep_latest(rows, key):
    best = {}
    for r in rows:
        k = key(r)
        if not k: continue
        if k not in best or r[9] > best[k][9]: best[k] = r
    return list(best.values())


def write(city, source, url, rows):
    rows = [r for r in rows if r[0] and r[4] > 0 and (r[5] or r[6] or r[7] or r[8])]
    for r in rows:
        for i in (4, 5, 6, 7, 8): r[i] = int(round(r[i]))
    os.makedirs(OUT, exist_ok=True)
    data = {'source': source, 'url': url, 'asOf': time.strftime('%Y-%m-%d'), 'cols': COLS, 'rows': rows}
    p = os.path.join(OUT, f'{city}.json')
    json.dump(data, open(p, 'w'), separators=(',', ':'))
    print(f'{city}: {len(rows)} buildings, {os.path.getsize(p)/1e6:.1f} MB')


def socrata(base, where, select, order_by):
    out, off = [], 0
    while True:
        q = urllib.parse.urlencode({'$select': select, '$where': where, '$limit': 50000, '$offset': off, '$order': order_by})
        page = json.loads(get(f'{base}?{q}'))
        out += page
        if len(page) < 50000: return out
        off += 50000


def nyc():
    base = 'https://data.cityofnewyork.us/resource/5zyy-y8am.json'
    sel = 'property_id,report_year,property_name,address_1,city,postal_code,largest_property_use_type,primary_property_type,property_gfa_self_reported,electricity_use_grid_purchase,electricity_use_grid_purchase_1,natural_gas_use_kbtu,fuel_oil_2_use_kbtu,fuel_oil_4_use_kbtu,fuel_oil_5_6_use_kbtu,district_steam_use_kbtu,energy_star_score,latitude,longitude,borough'
    raw = socrata(base, "report_year in ('2024','2025')", sel, 'property_id')
    rows = []
    for r in raw:
        kwh = num(r.get('electricity_use_grid_purchase_1')) or num(r.get('electricity_use_grid_purchase')) / KWH
        oil = (num(r.get('fuel_oil_2_use_kbtu')) + num(r.get('fuel_oil_4_use_kbtu')) + num(r.get('fuel_oil_5_6_use_kbtu'))) / OIL
        rows.append([title(r.get('property_name') or r.get('address_1')), title(r.get('address_1')) + (', ' + title(r.get('city')) if r.get('city') else ''), clean(r.get('postal_code'))[:5],
                     clean(r.get('largest_property_use_type') or r.get('primary_property_type')), num(r.get('property_gfa_self_reported')), kwh,
                     num(r.get('natural_gas_use_kbtu')) / THERM, oil, num(r.get('district_steam_use_kbtu')), int(num(r.get('report_year'))),
                     int(num(r.get('energy_star_score'))) or None, None, round(num(r.get('latitude')), 5) or None, round(num(r.get('longitude')), 5) or None, title(r.get('borough')), r.get('property_id')])
    rows = keep_latest(rows, lambda r: r[15])
    for r in rows: r.pop()
    write('nyc', 'NYC Local Law 84 benchmarking (NYC Open Data)', 'https://data.cityofnewyork.us/d/5zyy-y8am', rows)


def seattle():
    base = 'https://cos-data.seattle.gov/resource/teqw-tu6e.json'
    sel = 'osebuildingid,datayear,buildingname,address,city,zipcode,largestpropertyusetype,epapropertytype,propertygfatotal,propertygfabuildings,electricity_kwh,naturalgas_therms,steamuse_kbtu,energystarscore,latitude,longitude,neighborhood'
    raw = socrata(base, "datayear in ('2023','2024','2025')", sel, 'osebuildingid')
    rows = [[title(r.get('buildingname')), title(r.get('address')) + ', Seattle', clean(r.get('zipcode'))[:5], clean(r.get('largestpropertyusetype') or r.get('epapropertytype')),
             num(r.get('propertygfabuildings')) or num(r.get('propertygfatotal')), num(r.get('electricity_kwh')), num(r.get('naturalgas_therms')), 0, num(r.get('steamuse_kbtu')),
             int(num(r.get('datayear'))), int(num(r.get('energystarscore'))) or None, None, round(num(r.get('latitude')), 5) or None, round(num(r.get('longitude')), 5) or None, title(r.get('neighborhood')), r.get('osebuildingid')] for r in raw]
    rows = keep_latest(rows, lambda r: r[15])
    for r in rows: r.pop()
    write('wa', 'Seattle Building Energy Benchmarking (Seattle Open Data)', 'https://cos-data.seattle.gov/d/teqw-tu6e', rows)


def boston():
    rid, year = '87521565-7f15-4b8d-a225-ac4df9e3f309', 2024
    raw, off = [], 0
    while True:
        page = json.loads(get(f'https://data.boston.gov/api/3/action/datastore_search?resource_id={rid}&limit=5000&offset={off}'))['result']['records']
        raw += page
        if len(page) < 5000: break
        off += 5000
    g = lambda r, *ks: next((r[k] for k in ks if k in r and r[k] not in (None, '')), None)
    rows = []
    for r in raw:
        oil = sum(num(g(r, k)) for k in ('Fuel Oil 1 Usage (kBtu)', 'Fuel Oil 2 Usage (kBtu)', 'Fuel Oil 4 Usage (kBtu)', 'Fuel Oil 5 and 6 Usage (kBtu)')) / OIL
        z = clean(g(r, 'Building Address Zip  Code', 'Building Address Zip Code') or '')
        rows.append([title(g(r, 'Building Address')), title(g(r, 'Building Address')) + ', Boston', z.zfill(5) if z else '', clean(g(r, 'Largest Property Type')),
                     num(g(r, 'Reported Gross Floor Area (Sq Ft)')), num(g(r, 'Electricity Usage (kWh)')), num(g(r, 'Natural Gas Usage (kBtu)')) / THERM, oil,
                     num(g(r, 'District Steam Usage (kBtu)')), year, int(num(g(r, 'Energy Star Score'))) or None, None, None, None, ''])
    write('boston', 'Boston BERDO reported energy and water metrics (Analyze Boston)', 'https://data.boston.gov/dataset/b09a8b71-274b-4365-9ce6-49b8b44602ef', rows)


def dc():
    raw = get('https://opendata.dc.gov/api/v3/datasets/961d83512e8b44c893d866081840b2bf_45/downloads/data?format=csv&spatialRefId=4326&where=1%3D1')
    rows = []
    for r in csv.DictReader(io.StringIO(raw.decode('utf-8-sig'))):
        kwh = num(r.get('ELECTRICITYUSE_GRID_KWH'))
        if not kwh: continue
        rows.append([title(r.get('PROPERTYNAME') or r.get('REPORTEDADDRESS') or r.get('ADDRESSOFRECORD')), title(r.get('REPORTEDADDRESS') or r.get('ADDRESSOFRECORD')) + ', Washington, DC', clean(r.get('POSTALCODE'))[:5],
                     clean(r.get('PRIMARYPROPERTYTYPE_SELFSELECT') or r.get('PRIMARYPROPERTYTYPE_EPACALC')), num(r.get('REPORTEDBUILDINGGROSSFLOORAREA')) or num(r.get('TAXRECORDFLOORAREA')),
                     kwh, num(r.get('NATURALGASUSE_THERMS')), num(r.get('FUELOILANDDIESELFUELUSEKBTU')) / OIL, num(r.get('DISTRSTEAM_KBTU')), int(num(r.get('REPORTINGYEAR'))),
                     int(num(r.get('ENERGYSTARSCORE'))) or None, None, round(num(r.get('LATITUDE')), 5) or None, round(num(r.get('LONGITUDE')), 5) or None, ('Ward ' + clean(r.get('WARD'))) if r.get('WARD') else '', r.get('PID')])
    rows = keep_latest(rows, lambda r: r[15])
    for r in rows: r.pop()
    write('dc', 'DC Building Energy Benchmarking (Open Data DC)', 'https://opendata.dc.gov/datasets/DCGIS::building-energy-benchmarking', rows)


def denver():
    base = 'https://services1.arcgis.com/zdB7qR0BtYrg0Xpl/ArcGIS/rest/services/ODC__2022_Final_Master_Dataset/FeatureServer/28/query'
    raw, off = [], 0
    while True:
        q = urllib.parse.urlencode({'where': '1=1', 'outFields': '*', 'resultOffset': off, 'resultRecordCount': 2000, 'f': 'json', 'orderByFields': 'OBJECTID', 'outSR': 4326, 'returnGeometry': 'true'})
        page = [{**f['attributes'], '_g': f.get('geometry') or {}} for f in json.loads(get(f'{base}?{q}'))['features']]
        raw += page
        if len(page) < 2000: break
        off += 2000
    rows = []
    for r in raw:
        # Targets: the city moved its deadlines to 2028 (interim) and 2032 (final); the published second interim and adjusted final EUIs are the targets.
        t1 = num(r.get('Second_Interim_Target_EUI')) or num(r.get('First_Interim_Target_EUI'))
        t2 = num(r.get('Adjusted_Final_Target_EUI')) or num(r.get('Original_Final_Target_EUI'))
        rows.append([title(r.get('Property_Name') or r.get('Street')), title(r.get('Street')) + ', Denver', clean(r.get('Zipcode'))[:5], clean(r.get('Master_Property_Type') or r.get('Primary_Property_Type_Epa_Calcu')),
                     num(r.get('Master_Sq_Ft')), num(r.get('Electricity_Use_Grid_Purchase_a')), num(r.get('Natural_Gas_Use__kBtu_')) / THERM, 0, num(r.get('District_Steam_Use__kBtu_')),
                     int(num(r.get('Reporting_Year'))) - 1, int(num(r.get('Energy_Star_Score'))) or None, [round(t1, 1) or None, round(t2, 1) or None], round(num(r['_g'].get('y')), 5) or None, round(num(r['_g'].get('x')), 5) or None, ''])
    write('denver', 'Energize Denver benchmarking master dataset (City of Denver)', 'https://denvergov.org/energizedenver', rows)


if __name__ == '__main__':
    for f in (sys.argv[1:] or ['nyc', 'seattle', 'boston', 'dc', 'denver']):
        try: globals()[f]()
        except Exception as e: print(f, 'FAILED', e)
