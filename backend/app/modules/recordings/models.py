from app.db.database import AttrDict


class CourseRecording(AttrDict):
    collection_name = "course_recordings"


class VideoSubscriptionRequest(AttrDict):
    collection_name = "video_subscription_requests"
