import { TemplateTreeRep } from 'tempstack/types/report'
export type ServerEvent = 
    | { 
        type: 'template-report'
        data: TemplateTreeRep
    }

export type ClientCmd = {
    type: 'request-template-report'
}