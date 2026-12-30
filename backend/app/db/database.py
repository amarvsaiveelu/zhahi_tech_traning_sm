import uuid
from datetime import date, datetime, time
from enum import Enum
from typing import Any
from pymongo import MongoClient, ReturnDocument
from pymongo.database import Database
from app.core.config import settings


class AttrDict(dict):
    """Dict subclass supporting attribute access for Pydantic/ORM-style compatibility."""

    def __getattr__(self, key: str) -> Any:
        try:
            return self[key]
        except KeyError as exc:
            raise AttributeError(key) from exc

    def __setattr__(self, key: str, value: Any) -> None:
        self[key] = value

    def __delattr__(self, key: str) -> None:
        try:
            del self[key]
        except KeyError as exc:
            raise AttributeError(key) from exc


def wrap_attr(value: Any) -> Any:
    if isinstance(value, dict) and not isinstance(value, AttrDict):
        return AttrDict({k: wrap_attr(v) for k, v in value.items()})
    if isinstance(value, list):
        return [wrap_attr(v) for v in value]
    return value


def new_id() -> str:
    return str(uuid.uuid4())


def get_next_sequence(database: Database, name: str) -> int:
    doc = database["counters"].find_one_and_update(
        {"_id": name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(doc["seq"])


def to_mongo(value: Any) -> Any:
    if isinstance(value, Enum):
        return value.value
    if isinstance(value, uuid.UUID):
        return str(value)
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return value.isoformat()
    if isinstance(value, time):
        return value.isoformat()
    if isinstance(value, dict):
        return {k: to_mongo(v) for k, v in value.items()}
    if isinstance(value, list):
        return [to_mongo(v) for v in value]
    return value


def clean_doc(doc: dict | None) -> AttrDict | None:
    if doc is None:
        return None
    d = dict(doc)
    mongo_id = d.pop("_id", None)
    if "id" not in d and mongo_id is not None:
        d["id"] = str(mongo_id)
    return wrap_attr(d)


def clean_docs(docs: list[dict]) -> list[AttrDict]:
    return [clean_doc(d) for d in docs if d is not None]


def parse_date(value: Any) -> date | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    if isinstance(value, str):
        return date.fromisoformat(value[:10])
    return None


def parse_time(value: Any) -> time | None:
    if value is None:
        return None
    if isinstance(value, time):
        return value
    if isinstance(value, datetime):
        return value.time()
    if isinstance(value, str):
        return time.fromisoformat(value)
    return None


_client_kwargs: dict[str, Any] = {
    "serverSelectionTimeoutMS": 10000,
}
if settings.MONGODB_URI.startswith("mongodb+srv://") or "tls=true" in settings.MONGODB_URI.lower():
    try:
        import certifi
        _client_kwargs["tlsCAFile"] = certifi.where()
    except ImportError:
        pass

client: MongoClient = MongoClient(settings.MONGODB_URI, **_client_kwargs)
db: Database = client[settings.MONGODB_DB_NAME]


def get_db():
    yield db
