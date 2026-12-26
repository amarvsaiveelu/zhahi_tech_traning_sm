from app.db.database import AttrDict


class PlacementJob(AttrDict):
    collection_name = "placement_jobs"


class PlacementApplication(AttrDict):
    collection_name = "placement_applications"
