from app.db.database import AttrDict


class Role(AttrDict):
    collection_name = "roles"


class User(AttrDict):
    collection_name = "users"
