import os
import ibm_db
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="Plaque Generator API")

# Serve the static files (frontend)
app.mount("/static", StaticFiles(directory="static"), name="static")

# Database Connection Info
DB2_DATABASE = os.getenv("DB2_DB", os.getenv("DB2_DATABASE", "SULPAR"))
DB2_HOSTNAME = os.getenv("DB2_HOST", os.getenv("DB2_HOSTNAME", "sulpardb.dataciss.com.br"))
DB2_PORT = os.getenv("DB2_PORT", "50010")
DB2_PROTOCOL = os.getenv("DB2_PROTOCOL", "TCPIP")
DB2_UID = os.getenv("DB2_USER", os.getenv("DB2_UID", "consulta"))
DB2_PWD = os.getenv("DB2_PASSWORD", os.getenv("DB2_PWD", "zgID-!ZX7pQ$IOt"))

def get_db_connection():
    conn_str = (
        f"DATABASE={DB2_DATABASE};"
        f"HOSTNAME={DB2_HOSTNAME};"
        f"PORT={DB2_PORT};"
        f"PROTOCOL={DB2_PROTOCOL};"
        f"UID={DB2_UID};"
        f"PWD={DB2_PWD};"
    )
    try:
        conn = ibm_db.connect(conn_str, "", "")
        return conn
    except Exception as e:
        print(f"Error connecting to DB2: {e}")
        return None

from typing import List

class ProductResponse(BaseModel):
    codigo: str
    nome: str
    preco_antigo: str
    preco_novo: str
    codigo_barras: str
    validade: str

@app.get("/")
def read_root():
    return FileResponse("static/index.html")

@app.get("/api/products", response_model=List[ProductResponse])
def get_products(empresa_id: str = "1", promocao_id: str = "1"):
    conn = get_db_connection()
    if not conn:
        print("Using MOCK data as DB connection failed or is not configured.")
        mock_results = [
            {
                "codigo": "71152",
                "nome": "CORTADOR LEGUMES E RALADOR KEITA CR01",
                "preco_antigo": "R$ 12,00",
                "preco_novo": "7,99",
                "codigo_barras": "7897839701672",
                "validade": "2026-04-05"
            },
            {
                "codigo": "12345",
                "nome": "PRODUTO TESTE MOCKADO 2",
                "preco_antigo": "R$ 50,00",
                "preco_novo": "29,90",
                "codigo_barras": "1234567890123",
                "validade": "2026-12-31"
            }
        ]
        return mock_results
            
    try:
        sql = """
        SELECT
            PG.IDSUBPRODUTO,
            PG.DESCRRESPRODUTO,
            P.DESCRCOMPRODUTO,
            P.MODELO,
            P.EMBALAGEMSAIDA,
            PROM_GP.VALPRECO,
            PROM_G.DTFIMPROMOCAO AS DTVALIDADE,
            LEFT( CAST(VALPRECO AS VARCHAR(10)),LOCATE('.',CAST(VALPRECO AS VARCHAR(10)))-1) AS INTEIRO,
            LEFT(','||SUBSTRING(CAST(VALPRECO AS VARCHAR(10)),LOCATE('.',CAST(VALPRECO AS VARCHAR(10)))+1,LENGTH(CAST(VALPRECO AS VARCHAR(10)))),3) AS CENTAVOS,
        'R$ ' || REPLACE(
          TRIM(CHAR(DECIMAL(PPP.VALPRECOVAREJO, 15, 2))),
          '.',
          ','
        ) AS PRECONORMAL2,
         REPLACE(
          TRIM(CHAR(DECIMAL(VALPRECO, 15, 2))),
          '.',
          ','
        ) AS PRECOPROMO,
        PG.IDCODBARPROD
         FROM
            DBA.PROMOCAO_GESTAO AS PROM_G
            JOIN DBA.PROMOCAO_GESTAO_PRODUTO AS PROM_GP ON
                PROM_GP.IDPROMOCAO = PROM_G.IDPROMOCAO
            JOIN DBA.PRODUTO_GRADE AS PG ON
                PG.IDPRODUTO = PROM_GP.IDPRODUTO AND
                PG.IDSUBPRODUTO = PROM_GP.IDSUBPRODUTO
            JOIN DBA.PRODUTO AS P ON
                PG.IDPRODUTO = P.IDPRODUTO
           JOIN DBA.POLITICA_PRECO_PRODUTO PPP ON PPP.IDSUBPRODUTO = PROM_GP.IDSUBPRODUTO AND PPP.IDEMPRESA = ?
         WHERE
            PG.FLAGINATIVO = 'F' AND
            PROM_G.IDPROMOCAO IN (?) AND
            2 = 2
        ORDER BY P.DESCRCOMPRODUTO
        """
        stmt = ibm_db.prepare(conn, sql)
        
        # Bind parameters
        ibm_db.bind_param(stmt, 1, empresa_id)
        ibm_db.bind_param(stmt, 2, promocao_id)
        
        ibm_db.execute(stmt)
        
        results = []
        row = ibm_db.fetch_assoc(stmt)
        while row:
            results.append({
                "codigo": str(row.get('IDSUBPRODUTO', '')).strip(),
                "nome": str(row.get('DESCRCOMPRODUTO', '')).strip(),
                "preco_antigo": str(row.get('PRECONORMAL2', '')).strip(),
                "preco_novo": str(row.get('PRECOPROMO', '')).strip(),
                "codigo_barras": str(row.get('IDCODBARPROD', '')).strip(),
                "validade": str(row.get('DTVALIDADE', '')).strip()
            })
            row = ibm_db.fetch_assoc(stmt)
            
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        ibm_db.close(conn)
