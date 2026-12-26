from app.db.database import AttrDict


class Batch(AttrDict):
    collection_name = "batches"


class Venue(AttrDict):
    collection_name = "venues"
