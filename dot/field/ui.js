/** Retain the original UI and its built-in focus handling, Escape and modal lifecycle. */
import {UI as BasicUI} from './ui-r2.js'
import {Reader} from './reader.js'
export * from './ui-r2.js'
export class UI extends BasicUI{
 constructor(game){
  super(game)
  this.reader=new Reader(this)
  this.reader.update()
 }
 update(force){
  super.update(force)
  if(!this.hide)this.reader?.update()
 }
}
