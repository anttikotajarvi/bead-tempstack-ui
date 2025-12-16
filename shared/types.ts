import { JsonObject } from "tempstack/types/index";
import { TemplateTreeRep } from "tempstack/types/report";
export type ServerEvent = {
  type: "template-report";
  data: TemplateTreeRep;
};

export type ClientCmd =
  | {
      type: "request-template-report";
    }
  | {
      type: "render-templates";
      data: RenderOperation;
    };

export type RenderOperation = {
  name: string;
  templates: string[]; // array of template paths
  arguments: JsonObject;
};
