import {existsSync} from 'node:fs'
import {chromium} from 'playwright'
export async function start(width=1440,height=900,opts={}) {
 const software=process.env.XH_GPU==='0'||(process.env.XH_GPU!=='1'&&process.platform==='linux')
 const args=software?['--enable-unsafe-swiftshader','--disable-dev-shm-usage','--ignore-gpu-blocklist','--use-angle=swiftshader']:[]
 const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),headless:true,args})
 const page=await browser.newPage({viewport:{width,height},...opts})
 page.on('console',m=>{if (m.type()!=='debug') console.log(m.type(),m.text().slice(0,2000))})
 page.on('pageerror',e=>console.error('PAGE ERROR',e))
 page.on('requestfailed',r=>console.error('REQUEST FAILED',r.url().slice(0,150),r.failure().errorText))
 return {browser,page}
}
