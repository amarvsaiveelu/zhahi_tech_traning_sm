import json
from app.main import app

openapi = app.openapi()

with open("api_report.md", "w") as f:
    f.write("# API and Schema Structure Report\n\n")
    f.write("## 1. API Endpoints\n\n")
    f.write("| Endpoint | Method | Summary | Request Body Schema | Response Schema |\n")
    f.write("|---|---|---|---|---|\n")

    for path, path_item in openapi.get("paths", {}).items():
        for method, operation in path_item.items():
            summary = operation.get("summary", "")
            
            # Request body
            req_body = "None"
            if "requestBody" in operation:
                content = operation["requestBody"].get("content", {})
                if "application/json" in content:
                    schema_ref = content["application/json"].get("schema", {}).get("$ref", "")
                    if schema_ref:
                        req_body = schema_ref.split("/")[-1]

            # Response body
            res_body = "None"
            responses = operation.get("responses", {})
            if "200" in responses or "201" in responses:
                resp = responses.get("200", responses.get("201", {}))
                content = resp.get("content", {})
                if "application/json" in content:
                    schema = content["application/json"].get("schema", {})
                    if "$ref" in schema:
                        res_body = schema["$ref"].split("/")[-1]
                    elif schema.get("type") == "array" and "$ref" in schema.get("items", {}):
                        res_body = "Array[" + schema["items"]["$ref"].split("/")[-1] + "]"
                    else:
                        res_body = "Any"

            f.write(f"| `{path}` | `{method.upper()}` | {summary} | {req_body} | {res_body} |\n")

    f.write("\n## 2. Schemas (Data Structures)\n\n")
    schemas = openapi.get("components", {}).get("schemas", {})
    for schema_name, schema_info in schemas.items():
        f.write(f"### {schema_name}\n\n")
        f.write("| Property | Type | Required | Description |\n")
        f.write("|---|---|---|---|\n")
        
        properties = schema_info.get("properties", {})
        required = schema_info.get("required", [])
        
        for prop_name, prop_details in properties.items():
            prop_type = prop_details.get("type", "any")
            if "anyOf" in prop_details:
                types = [t.get("type", "null") for t in prop_details["anyOf"]]
                prop_type = " | ".join(types)
            is_req = "Yes" if prop_name in required else "No"
            desc = prop_details.get("title", "")
            f.write(f"| `{prop_name}` | {prop_type} | {is_req} | {desc} |\n")
        f.write("\n")
