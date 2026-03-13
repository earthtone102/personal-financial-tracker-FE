import { Injectable } from '@angular/core';
import { LogLevel } from '../models/log-level.model';

@Injectable({
  providedIn: 'root'
})

export class LoggerService {
  logLevel:LogLevel = new LogLevel();
  constructor() { }

  info(msg: string): void{
    this.logSetting(this.logLevel.Info, msg);
  }
  warn(msg:string):void{
    this.logSetting(this.logLevel.Warn, msg);
  }
  error(msg:string):void{
    this.logSetting(this.logLevel.Error, msg);
  }
  
  private logSetting(level: any, msg:string): void{
    if(level <= this.logLevel.Error){
      switch (level){
        case this.logLevel.None:
          return console.log(msg);
        case this.logLevel.Info:
          return console.info('%c'+msg, 'color: #6495ED');
        case this.logLevel.Warn:
          return console.warn('%c'+msg, 'color: #FF8C00');
        case this.logLevel.Error:
          return console.error('%c'+msg, 'color: #DC143C');
        default:
          console.debug(msg);
      }
    }
  }
}
