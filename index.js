import pup from 'puppeteer-core';

class dgii{
    static page = null
    constructor(browser){
        this.dBrowser = browser;
        this.browser;
    }
    async brow(){
        if(this.browser){
            this.browser = await pup.connect({
                browserWSEndpoint: this.dBrowser
            })
        }else{
            this.browser = await pup.launch({
                headless: false,
                executablePath: process.env.executablePath,
                userDataDir: './gas/'
            })
        }
        return this.browser
    }
    async vcedula(text){

        dgii.page = dgii.page? dgii.page : this.browser? await this.browser.newPage() : await (await this.brow()).newPage();
        const page = dgii.page;

        await page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 9_0_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13A404 Safari/601.1')

        let info = []
        await page.goto("https://dgii.gov.do/app/WebApps/ConsultasWeb2/ConsultasWeb/consultas/ciudadanos.aspx")

        await page.waitForSelector('#cphMain_txtCedula');
        const rncocedula = text?.replace(/[^0-9]/g, '');
        const VisibleAndActive = async (label) => {
            return await page.waitForSelector(label, { visible: true, timeout: 1000 }).catch(() => null) && await page.$(label) 
        }
            await page.type("#cphMain_txtCedula", rncocedula);
            await page.waitForSelector('#cphMain_btnBuscarCedula'); 
            await page.click('#cphMain_btnBuscarCedula'); 

            const tableActive = await VisibleAndActive('table')
            if(tableActive){
                const selector = async (label) => {
                    return await page.$(label) ? await page.evaluate(el => el.textContent.trim(), await page.$(label)) : null
                }
                
                for(let i = 1; i<11; i++){
                    info.push(await selector(`table tr:nth-of-type(${i}) td:nth-of-type(2)`))
                }
            }
            if(info[3]){
                return {
                    rnc: info[3],
                    namereason: info[0],
                    comercialname: info[2],
                    category: info[4],
                    status: info[1],
                    typodoc: rncocedula?.length === 9 ? "RNC" : "Cédula"
            
                }
            }else{
                const msg = await page.evaluate(async () =>{
                    return document.querySelector("#cphMain_divAlertDanger")?.textContent === 'El RNC/Cédula consultado no se encuentra inscrito como Registrado.'
                })
                if(!msg){
                    await validatePerson(text)
                }
            }
       
    }
    async vrnc(text){
        let info = [];
        dgii.page = dgii.page? dgii.page : await (await this.brow()).newPage();
        await dgii.page.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 9_0_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13A404 Safari/601.1');

        const page = dgii.page
        await page.goto("https://dgii.gov.do/app/WebApps/ConsultasWeb2/ConsultasWeb/consultas/rnc.aspx")
        await page.waitForSelector('#cphMain_txtRNCCedula');
        const rncocedula = text?.replace(/[^0-9]/g, '');
        const VisibleAndActive = async (label) => {
            return await page.$(label) && await page.waitForSelector(label, { visible: true, timeout: 1000 }).catch(() => null)
        }
        if(rncocedula?.length === 9 || rncocedula?.length === 11){
            await page.type("#cphMain_txtRNCCedula", rncocedula);
            await page.waitForSelector('#cphMain_btnBuscarPorRNC'); 
            await page.click('#cphMain_btnBuscarPorRNC'); 

            const m = await VisibleAndActive("#cphMain_lblInformacion") ? await page.$eval('#cphMain_lblInformacion', t => t?.textContent) : ''

            const tableActive = await VisibleAndActive('table')
            if(tableActive){
                const selector = async (label) => {
                    return await page.$(label) ? await page.evaluate(el => el.textContent.trim(), await page.$(label)) : null
                }
                
                for(let i = 1; i<11; i++){
                    info.push(await selector(`table tr:nth-of-type(${i}) td:nth-of-type(2)`))
                }
            }

            if(info[0]){
                return {
                    mWarning: m,
                    rnc: info[0],
                    namereason: info[1],
                    comercialname: info[2],
                    category: info[3],
                    payscheme: info[4],
                    status: info[5],
                    economicactivity: info[6],
                    admlocal: info[7],
                    facElec: info[8],
                    VHM: info[9],
                    typodoc: rncocedula?.length === 9 ? "RNC" : "Cédula"
                }
            }else{
                const msg = await page.evaluate(async () =>{
                    return document.querySelector("#cphMain_lblInformacion")?.textContent != 'El RNC/Cédula consultado no se encuentra inscrito como Contribuyente.'
                })
                return msg
            }
        }else{    
            return
        }
    }
    async verifyRNCorCedula(rncocedula, restart){
        if(!(rncocedula.length == 9 || rncocedula.length == 11)) return undefined;
        do{
            try{
                const RNCresult = await this.vrnc(rncocedula);
                return RNCresult ? RNCresult : await this.vcedula(rncocedula);
            }catch(e){
                dgii.page = null;
                continue
            }
        }while(restart)

    }
}
export { dgii }
