sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/core/library",
    'sap/ui/model/type/String',
    "sap/m/Text",
    "../controller/modules/Base",
    "../util/Formatter",
    "../custom/CusValueHelpDialog",
    'sap/m/Token',
    'sap/ui/table/Column',
	'sap/m/Column',
    'sap/m/Label'
],
    /**
     * @param {typeof sap.ui.core.mvc.Controller} Controller
     */   
    function ( JSONModel,coreLibrary,TypeString,Text,Base,
              Formatter,CusValueHelpDialog,Token,UIColumn, MColumn,Label)
        {
        "use strict";
        var ValueState = coreLibrary.ValueState;
        const SortOrder = coreLibrary.SortOrder;
        return Base.extend("com.bosch.rb1m.sd.data2mail.sdddata2mail.controller.ShipmentPrintoutData2mail", {
            onInit: function () {
               Base.prototype.onInit.apply(this);               
               // debugger;
                var oIDGenPanel1= this.getView().byId("_IDGenPanel1");
                this.fnSetBusyIndicatorOnDetailControls(oIDGenPanel1, true);
               
                this.fnInitializeSettingsModel();
                this.fnGetEmail();
                this.fnGetLanguage();
                let oModel = this.getOwnerComponent().getModel("mainService");
               // oModel.setDefaultBindingMode(BindingMode.TwoWay);
                this.getView().setModel(oModel);           
                // Value Help Dialog filters with suggestions
                var oMultiInputWithSuggestions = this.byId("multiInputFOs");
                this._oMultiInputWithSuggestions = oMultiInputWithSuggestions;
                var oMultiInputWithSuggestionsCO = this.byId("multiInputCos");
                this._oMultiInputWithSuggestionsCO = oMultiInputWithSuggestionsCO;               
                this.fnSetBusyIndicatorOnDetailControls(oIDGenPanel1, false);               
            },
            /* Settings Model */
            fnInitializeSettingsModel: function () {              
                var oSettingsModel = new JSONModel({
                    freightOrders: [],
                    outputtypeList: [],
                    outputinvs: [],
                    consignmentorders: [],
                    email1: "",
                    emailaddress: [],
                    emailtexts: [],
                    emailfreetext: "",
                    languages: [],
                    selectedlangu: "",
                    CommonFieldsSet: [],
                    CommonFieldsLabel: [],
                    CommonFieldsColumns: [],
                    FieldsSetInlineCount:[],
                    mergeOptions: [],
                    selectedmergeopt: "",
                    foEnable: true,
                    coEnable: true,

                });
                this.setModel(oSettingsModel, "settings"); 
                this.fnInitDataMergeOption();        
            },
            fnInitDataMergeOption: function(){
                let a = [];
                let b = new Array();
                b.key = "01";
                b.text = "One Mail per CO, all documents as single pdfs";
                a.push(b);
                 b = new Array();
                b.key = "02";
                b.text = "One Mail per carrier, only one pdf per FO";
                a.push(b);
                b = new Array();
                b.key = "03";
                b.text = "One mail per carrier, one pdf per CO";
                a.push(b);
                b = new Array();
                b.key = "04";
                b.text = "One Mail per CO, only one pdf";
                a.push(b);
                b = new Array();
                b.key = "05";
                b.text = "One Mail per FO, only one pdf";
                a.push(b);
                b = new Array();
                b.key = "06";
                b.text = "One mail per document";
                a.push(b);
                this.getModel("settings").setProperty("/mergeOptions", a)   
                this.getModel("settings").setProperty("/selectedmergeopt", "01")
            },
            fnGetEmail: function (aFilter) {
                this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("txtEmail_1"), true);      
                this.getService().getEmail(aFilter).then(
                    function (aData) {                                   
                        for(let i =0; i< aData.length; i++)
                        {
                            this.getModel("settings").setProperty("/email1", aData[i].EmailID)  
                        }
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("txtEmail_1"), false);   
                    }.bind(this),
                    function (oError) {}.bind(this)
                );
            },
            fnGetLanguage: function (aFilter) {
                var _idComboBoxLangu = this.getView().byId("idComboBoxLangu");
                this.fnSetBusyIndicatorOnDetailControls(_idComboBoxLangu, true);
                this.getService().getLanguage(aFilter).then(
                    function (aData) {                                   
                        this.getView().getModel("settings").setProperty("/languages", aData)
                        for( let i =0;i<aData.length;i++)
                        {
                            if(aData[i].LoadDefault.length>0)
                            {
                               // debugger;

                                var sSelectedKey = aData[i].Laiso;
                                var _odata1 = this.getModel("settings").getProperty("/emailtexts"); 
                                var b1 = this._fnFilterGetTokens();
                                if(_odata1.length<=0 || b1.length <=0)
                                {
                                 this.getView().getModel("settings").setProperty("/selectedlangu", sSelectedKey)
                                }
                                break;
                            }
                        }
                        
					/* Select the last template */
					
					setTimeout(function () { // Wait for combox render is done

                       // debugger;
                        var _odata = this.getModel("settings").getProperty("/emailtexts"); 
                        var b = this._fnFilterGetTokens();
                        if(_odata.length<=0 || b.length <=0)
                        {
                            var sSelectedKey = this.getModel("settings").getProperty("/selectedlangu");
                            this.getView().byId("idComboBoxLangu").setSelectedKey(sSelectedKey);
                        }
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("idComboBoxLangu"), false);    

					}.bind(this), 500);
                    }.bind(this),
                    function (oError) {
                        this.fnSetBusyIndicatorOnDetailControls(_idComboBoxLangu, false);
                    }.bind(this)
                );
            },
            fnStandardText: function (aFilter) {
                //debugger;
                
                var x = this.getView().byId("RB1_Predf").getSelected();
                if( x == true )
                {
                    this.setBusy(true);
                    if(aFilter.length > 0)
                    {
                        this.getModel("settings").setProperty("/emailtexts", []); 
                        var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                        var sHtmlValue = '';    
                        _oRtxt.setValue(sHtmlValue);
                        var aFilter1 = aFilter;
                        aFilter1.push(
                            //FreightOrderDocument
                            new sap.ui.model.Filter("Language", sap.ui.model.FilterOperator.EQ,this.getView().getModel("settings").getProperty("/selectedlangu"))
                        );
                        this.getService().getStandardText(aFilter1).then(
                            function (aData) {           
                                this.setBusy(false);                        
                                //this.getView().getModel("settings").setProperty("/emailaddress", aData);
                                this.getModel("settings").setProperty("/emailtexts", aData); 
                                if(aData.length > 0)
                                {
                                    var aFilter2 = [];
                                    aFilter2.push(
                                        //FreightOrderDocument
                                        new sap.ui.model.Filter("TextID", sap.ui.model.FilterOperator.EQ,aData[0].TextID)
                                    );
                                   // debugger;
                                    this.fnGetLanguage(aFilter2);

                                    for(let i =0; i< aData.length; i++)
                                    {                                   
                                      //  debugger;
                                       // this.fnGetStandardText(aData);
                                       let _htmlParaGBeg = "<p>";
                                       let _htmlParaGEnd = "</p>";
                                       let _htmlBreakLine = "<br>";
                                       sHtmlValue = sHtmlValue + _htmlParaGBeg + aData[i].TextValue + _htmlParaGEnd;   
                                       this.getView().byId("_IDGenRichTextEditor1").setValue(sHtmlValue);
                                       this.getView().byId("_IDGenRichTextEditor1").setEditable(false);
                                       this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                                       this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                                    }    
                                }
                                else{
                                   var _message = this.getResourceBundle().getText("dialog.error.emailtext.select.language.nodata");
                                    sap.m.MessageBox.show(_message, {
                                        icon: sap.m.MessageBox.Icon.ERROR,
                                        title: "Error"
                                    }); 
                                }          
                            }.bind(this),
                            function (oError) {
                                this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                                this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                                this.setBusy(false);
                            }.bind(this)
                        );
                    }  
                    else
                    {
                        this.setBusy(false);
                        this.getModel("settings").setProperty("/emailtexts", []); 
                        var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                        var sHtmlValue = '';    
                        _oRtxt.setValue(sHtmlValue);
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                    }  
                }
            },
            onSelectRadPredf:function (evt)
            {      
                if(evt.mParameters.selected == true)
                {
                    this.getView().getModel("settings").setProperty("/emailtexts", []); 
                    var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                    var sHtmlValue = '';    
                    _oRtxt.setValue(sHtmlValue);
    
                    var _array = this._fnFilterGetTokens();
                    if(_array.length>0)
                    {
                      
                        this.fnStandardText( this._fnFilterGetTokens() );                      
                      
                    }     
                    this.getView().byId("_IDGenRichTextEditor1").setEditable(false);
                }
                else
                {
                     var _RB1_Predf = this.getView().byId("RB1_Predf") ;
                     _RB1_Predf.setSelected(false);  
                }
                       
            },

            onSelectGenItem1Green:function (evt)
            {      
                if(evt.mParameters.selected == true){}
                else
                {
                   
                      this.getView().byId("_IDGenItem1Green").setSelected(false);  
                }
                this.fnGetOutputType(this._fnFilterGetTokens());        
            },
            onSelectGenItem1Yellow:function (evt)
            {      
                if(evt.mParameters.selected == true){}
                else
                {
                   
                      this.getView().byId("_IDGenItemYellow").setSelected(false);  
                }
                this.fnGetOutputType(this._fnFilterGetTokens()); 
                       
            },
            onSelectRadFree:function (evt)
            {               
               
                if(evt.mParameters.selected == true)
                {
                    this.getModel("settings").setProperty("/emailtexts", []); 
                    var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                    var sHtmlValue = '';    
                    _oRtxt.setValue(sHtmlValue);
                    _oRtxt.setEditable(true);
                    sHtmlValue = this.getModel("settings").getProperty("/emailfreetext");
                    _oRtxt.setValue(sHtmlValue);  
                    this.getView().byId("_IDGenRichTextEditor1").setEditable(true);
                }
                else{
                     var _RB1_free = this.getView().byId("RB1_free") ;
                    _RB1_free.setSelected(false); 
                }
            },

            onUpdateFreetext:function(oEvent){
                var y = this.getView().byId("RB1_free").getSelected()
                var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                var sHtmlValue = '';
                if(y==true)
                {
                    sHtmlValue = _oRtxt.getValue();  
                    if(sHtmlValue)
                    {
                      if(sHtmlValue.length > 0)
                      {
                         this.getModel("settings").setProperty("/emailfreetext", sHtmlValue);
                      }
                    }
                }
            },
  
            _fnCheckBeforeSubmit: function () {
              //  debugger;
               var _incl_unprocessed = this._fnGetUnprocessed();
                var a = false;
                var _message 
                var _payload_output = this._fnGetOutputTypeSubmit();
                if( _payload_output.length > 0)
                {
                    a = true;
                }
                else{     
                    
                     _message = this.getResourceBundle().getText("dialog.error.outputtype.nodata");
                        sap.m.MessageBox.show(_message, {
                            icon: sap.m.MessageBox.Icon.ERROR,
                            title: "Error"
                        }); 
                        a = false; 
                        return a;
                        
                    /* var _chk_dir_invoice = this.getView().byId("chk_dir_invoice");
                    var _direct_invoice = this._fnConvertTruefale( _chk_dir_invoice.getSelected() );
                  
                    var _chk_eprt_excel = this.getView().byId("chk_eprt_excel");
                    var _excel_export = this._fnConvertTruefale( _chk_eprt_excel.getSelected() );
                    if( _direct_invoice == "" && _excel_export == "" )
                    {
                        _message = this.getResourceBundle().getText("dialog.error.outputtype.nodata");
                        sap.m.MessageBox.show(_message, {
                            icon: sap.m.MessageBox.Icon.ERROR,
                            title: "Error"
                        }); 
                        a = false; 
                        return a;
                    }
                    else {
                            if(this._fnCheckInputFoCo() == true)
                             { a = true; }
                            else { 
                                a = false;
                                _message = this.getResourceBundle().getText("dialog.error.outputtype.nodata");
                                sap.m.MessageBox.show(_message, {
                                    icon: sap.m.MessageBox.Icon.ERROR,
                                    title: "Error"
                                }); 
                                return a;
                            }
                        } */
                }
                var payload_mail = this._fnGetEmailAdrressSubmit();
                if( payload_mail.length > 0)
                {
                    a = true;
                }
                else{
                    _message = this.getResourceBundle().getText("dialog.error.emailAddress.nodata");
                    sap.m.MessageBox.show(_message, {
                        icon: sap.m.MessageBox.Icon.ERROR,
                        title: "Error"
                    }); 
                    a = false; 
                    return a;
                }
                var _payloadbodyText = this._fnGetEmailTextSubmit();
                if( _payloadbodyText.length > 0)
                {
                    a = true;
                }
                else{
                    _message = this.getResourceBundle().getText("dialog.error.emailText.nodata");
                    sap.m.MessageBox.show(_message, {
                        icon: sap.m.MessageBox.Icon.ERROR,
                        title: "Error"
                    }); 
                    a = false; 
                    return a;
                }
                return a;
            },
            onExecuteBtnPress : function () {
               //var oData = [];
              // debugger;
               let aFilter = [];
               this.setBusy(true);
               if( this._fnCheckBeforeSubmit() == true)
               {                        
                    var oMultiInputCos = this.getView().byId("multiInputCos");
                    var aTokensCO = oMultiInputCos.getTokens();
                    if(aTokensCO.length>0)
                    {   
                        var oData =  this._fnGetSubmitData();    
                        var _payload_co = this._fnGetCOSubmit();
                        _payload_co.forEach((_oRPayloadCO) => {
                            oData.Root2CONav.push(_oRPayloadCO);
                        });   
                        this.fnPostSendMail(oData);
                    }
                    else{
                        var oMultiInputFos = this.getView().byId("multiInputFOs");
                        var aTokensFO = oMultiInputFos.getTokens();
                        for(var i =0;i<aTokensFO.length;i++)
                        {
                          if(aTokensFO[i])
                          {                           
                              aFilter.push(
                                  //FreightOrderDocument
                                  new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                              );
                          }
                        }
                        if(aFilter.length > 0)
                        {
                            this.getService().getConsignmentOrder(aFilter).then(
                                function (oData1) {        
                                       
                                  var oData =  this._fnGetSubmitData();    
                                  var _payload_co = this._fnGetCOSubmit_2(oData1.results); 
                                  _payload_co.forEach((_oRPayloadCO) => {
                                      oData.Root2CONav.push(_oRPayloadCO);
                                  });   
                                  this.fnPostSendMail(oData);
                                }.bind(this),
                                function (oError) {
                                    this.setBusy(false);                        
                                }.bind(this)
                            ); 
                        }                         
                    }                
               }
               else{
                this.setBusy(false);
               }             
            },
            fnPostSendMail :function(oData){
                     
                this.getService().postProcessDeepEntity(oData).then(
                    function (aData) {   
                        this.setBusy(false);   
                        if (aData.hasOwnProperty("__batchResponses") && aData.__batchResponses.length > 0) {
                            for (var i = 0; i < aData.__batchResponses.length; i++) {
                                    var oStatusResponse = aData.__batchResponses[i];
                                    if (oStatusResponse.hasOwnProperty("__changeResponses") ) {
                                        if (i === 0) {
                                            var ochangeResponse = oStatusResponse.__changeResponses[0];
                                            if( ochangeResponse.statusCode >= 200 && ochangeResponse.statusCode < 300)
                                            var b = JSON.parse(ochangeResponse.headers["sap-message"])
                                            var oMessage = b.message;
                                            if(b.severity == "success")
                                            {
                                                this._fnHandleSuccessExe(oMessage);  
                                            }
                                            else{
                                                this._fnHandleErrorExe();
                                            }
                                        }
                                    }
                                    else{
                                        this.setBusy(false);
                                        this._fnHandleErrorExe();
                                    }
                                }
                            }                             
                        }.bind(this),
                        function (oError) {    
                            this.setBusy(false);
                            this._fnHandleErrorExe();

                            }.bind(this)
                    );
            },
            _fnHandleSuccessExe: function (_aMessage) {
                this.setBusy(false);
                 var _message = this.getResourceBundle().getText("dialog.success.complete");
                 sap.m.MessageBox.show(_aMessage, {
                     icon: sap.m.MessageBox.Icon.SUCCESS,
                     title: "Success"
                 }); 
            },
            _fnHandleErrorExe: function (error) {
                this.setBusy(false);
                // Log.error("Perform submitting decision failed!");
                //MessageToast.show(this.getResourceBundle().getText("dialog.error.complete"));
                var _message = this.getResourceBundle().getText("dialog.error.complete");
                sap.m.MessageBox.show(_message, {
                    icon: sap.m.MessageBox.Icon.ERROR,
                    title: "Error"
                }); 
            },        
            onCboxMultiInputCosChange: function (aTokens) {
                /* Module filter */
               // debugger
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                var aTokensCO = aTokens;
                this.aTokensCOArr = aTokensCO;
                var aTokensFO = oMultiInputFOs.getTokens(); 
                //=======
                let aFilter = [];   
                aTokensFO = oMultiInputFOs.getTokens();  
                if (aTokensFO .length > 0)
                {
                  for(var i =0;i<aTokensFO.length;i++)
                  {
                    if(aTokensFO[i])
                    {
                        aTokensFO[i].setText(aTokensFO[i].getKey());
                        aFilter.push(
                            //FreightOrderDocument
                            new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                        );
                    }
                  }
                }
                if (aTokensCO .length > 0)
                {
                  for(var i =0;i<aTokensCO.length;i++)
                  {
                     if(aTokensCO[i]){
                        aTokensCO[i].setText(aTokensCO[i].getKey());
                        aFilter.push(
                            //FreightOrderDocument
                            new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, aTokensCO[i].getKey())
                        );
                     }
                  }
                }
                this.fnGetOutputType(aFilter);   
                this.fnStandardText( this._fnFilterGetTokens() );  
            },
            onSetDefaultItemsOutputType: function (oEvent) {
                var oTable = this.getView().byId("idTableOutputType");
                var aItems = oTable.getItems();
                for(var i =0;i<aItems.length;i++){
                   // debugger;
                    var aCells = aItems[i].getCells();
                    // I know select is at 0th cell, so I can use aCells[0].
                    var rowOutput = aCells[0].getText();
                    var rowMessage = aCells[1].getText();
                    if(rowOutput == 'YO2A' && rowMessage == 'V2')
                    {
                       // aItems.addSelectedKeys();
                        oTable.setSelectedItem(aItems[i],true);
                    }
                    else if(rowOutput == 'YO7A' && rowMessage == 'V7')
                    {
                        oTable.setSelectedItem(aItems[i],true);
                    }
                    else{
                        oTable.setSelectedItem(aItems[i],false);
                    }
                }
            },
            onSelectChangeUnprocessed: function (oEvent) {                    
                this.fnGetOutputType(this._fnFilterGetTokens()); 
            },
            fnGetOutputType: function (aFilter) {
               // debugger;
                if(aFilter.length > 0)
                {
                    var oidTableOutputType = this.getView().byId("idTableOutputType");
                    this.fnSetBusyIndicatorOnDetailControls(oidTableOutputType, true);
                     
                    var _incl_unprocessed = this._fnGetUnprocessed();
                    aFilter.push(
                        new sap.ui.model.Filter("ProcessStatus", sap.ui.model.FilterOperator.EQ, _incl_unprocessed)
                    );
                    this.getService().getOutputType(aFilter).then(
                        function (aData) {       
                            this.getModel("settings").setProperty("/outputtypes", []);                          
                            this.getModel("settings").setProperty("/outputtypes", aData);
                           // debugger;
                            this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("idTableOutputType"), false);
                            this.setBusy(false);
                            this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                            this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                            // testing Purpose
                            /*   var _oRow = {
                                "FreightOrderDocument": "",
                                "Document":"",
                                "Application":"CO",
                                "MessageType":"CO10",
                                "Language":"",
                                "Description":"Transport Order VDA4922",
                                "ProgramName":"",
                                "FormName":"",
                                "Partner":"",
                                "PartnerFuntionc":""
                            };
                            let _payload = [];
                            _payload.push(_oRow);
                            _oRow = {
                                "FreightOrderDocument": "",
                                "Document":"",
                                "Application":"CO",
                                "MessageType":"CO50",
                                "Language":"",
                                "Description":"EDI Goods Issue Slip VDA4912",
                                "ProgramName":"",
                                "FormName":"",
                                "Partner":"",
                                "PartnerFuntionc":""
                            };
                            _payload.push(_oRow);
                            this.getModel("settings").setProperty("/outputtypes", _payload);  */ 
                            // End of testing Purpose


                        }.bind(this),
                        function (oError) {
                            this.getView().getModel("settings").setProperty("/outputtypes", []);             
                             this.setBusy(false); 
                             this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                             this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                             this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("idTableOutputType"), false);
                            }.bind(this)
                    );
                }
                else{
                    this.getView().getModel("settings").setProperty("/emailtexts", []);
                    var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                    var sHtmlValue = '';    
                    _oRtxt.setValue(sHtmlValue);
                    this.getModel("settings").setProperty("/outputtypes",[]);
                    this.fnSetBusyIndicatorOnDetailControls( this.getView().byId("idTableOutputType"), false);
                    this.setBusy(false); 
                    this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                    this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                }
              
            },          
            fnSetBusyIndicatorOnDetailControls: function (oControl, bShowBusy) {
                    if (oControl) {
                        var iDelay = 0;
                        if (!bShowBusy) {
                            iDelay = 1000;
                        }
                        oControl.setBusyIndicatorDelay(iDelay).setBusy(bShowBusy);
                    }
                },
                
             onValueHelpFos:  function() {     
                   
                    var oMultiInputFOs = this.getView().byId("multiInputFOs");
                    var oMultiInputCOs = this.getView().byId("multiInputCos");
                    this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, true);
                    var oSettingsModel =  this.getModel("settings"); 
                    var aTokensCO = oMultiInputCOs.getTokens();
                    let aFilter = [];   
                    if (aTokensCO .length > 0)
                    {
                        for(var i =0;i<aTokensCO.length;i++)
                        {
                            if(aTokensCO[i])
                            {
                                aTokensCO[i].setText(aTokensCO[i].getKey());
                                aFilter.push(
                                    //FreightOrderDocument
                                    new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, aTokensCO[i].getKey())
                                );
                            }
                        }
                    }
                    if(aFilter.length > 0){
                        this.getService().getFreightOrder(aFilter).then(
                            function (oData) {                                    
                               // debugger;
                                this.getModel("settings").setProperty("/freightOrders", oData.results);
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                               // this._fnGetFoCoData(oData);       
                                var oMultiInputFOs = this.getView().byId("multiInputFOs");          
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                                this.callValueHelpFos();
                           // debugger;
                            }.bind(this),
                            function (oError) {
                                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                               // this._oMultiInputWithSuggestions.setValue(""); 
                            }.bind(this)
                        );  
                    }
                    else{
                        this.getModel("settings").setProperty("/freightOrders", []);
                        var oMultiInputFOs = this.getView().byId("multiInputFOs");          
                        this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                        this.callValueHelpFos();
                       // this._oMultiInputWithSuggestions.setValue("");
                    }
                        
             },                        
             onValueHelpCos:  function() {
               // debugger;
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                var oMultiInputCOs = this.getView().byId("multiInputCos");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, true);
                    var aTokensFO = oMultiInputFOs.getTokens();
                    let aFilter = [];   
                    if (aTokensFO .length > 0)
                    {
                      for(var i =0;i<aTokensFO.length;i++)
                      {
                        if(aTokensFO[i]){
                            aTokensFO[i].setText(aTokensFO[i].getKey());
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                            );
                        }
                      }
                    }     
                    this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, true);
                    if(aFilter.length > 0)
                    {
                        this.getService().getConsignmentOrder(aFilter).then(
                            function (oData) {        
                                
                              //  debugger;
                            //  this._fnGetFoCoData(oData);      
                                this.getModel("settings").setProperty("/consignmentorders", oData.results);  
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);                  
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, false);
                                this.callValueHelpCos();
                                //this.onValueHelpCODemo();
                                this._oMultiInputWithSuggestionsCO.setValue("");
                            //debugger;
                            }.bind(this),
                            function (oError) {
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, false);
                                this._oMultiInputWithSuggestionsCO.setValue(""); 
                                
                            }.bind(this)
                        ); 
                    }
                    else{
                        this.getModel("settings").setProperty("/consignmentorders", []);    
                        this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, false);
                        this.callValueHelpCos();
                        //this.onValueHelpCODemo();
                        this._oMultiInputWithSuggestionsCO.setValue("");
                    }
               },
             callValueHelpFos:  function() {

                 //this._oBasicSearchFieldWithSuggestions = new SearchField(); 
                 //this._oBasicSearchFieldWithSuggestions.setPlaceholder("Enter Freight Order");
                 this.pDialogWithSuggestions = this.loadFragment({
                     name: "com.bosch.rb1m.sd.data2mail.sdddata2mail.view.ValueHelpDialogFreightOders"
                 }).then(function(oDialogSuggestions) {
                     var oFilterBar = oDialogSuggestions.getFilterBar() ,
                     oColumnFreightOrder, oColumnCarrier,                    
                     oColumnCreatedOn, oColumnCreatedBy;
                     this._oVHDWithSuggestions = oDialogSuggestions;
                     this._oRowsCountFO = 0;     
                     this.getView().addDependent(oDialogSuggestions);     
                     var o_IDMultiInputCO = this.byId("_IDMultiInputCO");
                     o_IDMultiInputCO.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "CODocument",
                                "value1": text,
                                "value2": ""
                            });;
                     });
      
                     var o_IDMultiInputCarrier = this.byId("_IDMultiInputCarrier");
                     o_IDMultiInputCarrier.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "Carrier",
                                "value1": text,
                                "value2": ""
                            });
                     });
                     var o_IDMultiInputShiptoParty = this.byId("_IDMultiInputShiptoParty");
                     o_IDMultiInputShiptoParty.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "ShiptoParty",
                                "value1": text,
                                "value2": ""
                            });
                     });
                     var o_IDMultiInputCreatedBy = this.byId("_IDMultiInputCreatedBy");
                     o_IDMultiInputCreatedBy.addValidator(function(args){             
                                var text = args.text.toUpperCase();
                                var text1 = args.text.toUpperCase();
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.EQ,
                                "keyField": "CreatedBy",
                                "value1": text,
                                "value2": ""
                            });
                     });

                     var o_IDMultiInputLifeCycle = this.byId("_IDMultiInputLifeCycle");
                     o_IDMultiInputLifeCycle.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "LifeCycle",
                                "value1": text,
                                "value2": ""
                            });
                     });

                     var o_IDMultiInputPlantandExcGroup = this.byId("_IDMultiInputPlantandExcGroup");
                     o_IDMultiInputPlantandExcGroup.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "OrgUnitGroup",
                                "value1": text,
                                "value2": ""
                            });
                     });

                     var o_IDMultiInputFreightOrderType = this.byId("_IDMultiInputFreightOrderType");
                     o_IDMultiInputFreightOrderType.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "FreightOrderType",
                                "value1": text,
                                "value2": ""
                            });
                     });

                     var o_IDMultiInputTransportPlanningStatus = this.byId("_IDMultiInputTransportPlanningStatus");
                     o_IDMultiInputTransportPlanningStatus.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "*" + args.text + "*";
                             return new Token({key: text, text: text1}).data("range", {
                                "include": true,
                                "operation": sap.ui.model.FilterOperator.Contains,
                                "keyField": "PlanningStatus",
                                "value1": text,
                                "value2": ""
                            });
                     });

                     var o_IDMultiInputCreatedon = this.byId("_IDMultiInputCreatedon");
                     o_IDMultiInputCreatedon.addValidator(function(args){             
                             var text = args.text;
                             var text1 = "=" + args.text ;
                             if(Formatter.isDateValid(args.text))
                             {
                                let validate = Formatter.fnFormatStringDateTime(args.text);
                                o_IDMultiInputCreatedon.setValueState(sap.ui.core.ValueState.None);
                                return new Token({key: text, text: text1}).data("range", {
                                    "include": true,
                                    "operation": sap.ui.model.FilterOperator.EQ,
                                    "keyField": "Date",
                                    "value1": validate,
                                    "value2": ""
                                });
                             }
                             else{
                                o_IDMultiInputCreatedon.setValueState(sap.ui.core.ValueState.Error);
                                o_IDMultiInputCreatedon.setValueStateText("Invalid date!");
                             }
                        
                     });

                     // Set key fields for filtering in the Define Conditions Tab
                      oDialogSuggestions.setRangeKeyFields([{
                          label: "Freight Order",
                          key: "FreightOrderDocument",
                          type: "string",
                          typeInstance: new TypeString({}, {
                              maxLength: 20
                          })
                        }
                        ]);     
                     // Set Basic Search for FilterBar
                     oFilterBar.setFilterBarExpanded(true);
                    //  oFilterBar.setBasicSearch(this._oBasicSearchFieldWithSuggestions);     
                    //  // Trigger filter bar search when the basic search is fired
                    //  this._oBasicSearchFieldWithSuggestions.attachSearch(function() {
                    //      oFilterBar.search();
                    //  });     
                     oDialogSuggestions.getTableAsync().then(function (oTable) {     

                        oTable.setModel( this.getModel("settings"));  
                        //oTable.setProperty("enableSelectAll", false);
                       // oTable.setProperty("selectionMode", "Single");
                        //oTable.setProperty("threshold", 15);
                        oTable.setSelectionMode(sap.ui.table.SelectionMode.MultiToggle);
                        oTable.setThreshold(15);
                        oTable.setEnableSelectAll(true);
                        oTable.setEnableBusyIndicator(true);
                        //oTable.setTitle("Items");
                        //oTable.setProperty("enableBusyIndicator", true);
                         // For Desktop and tabled the default table is sap.ui.table.Table
                         if (oTable.bindRows) {                          
                             // Bind rows to the ODataModel and add columns
                             oTable.bindAggregation("rows", {
                                 path: "settings>/freightOrders",
                                 parameters: {
                                    operationMode: "Client"
                                 },
                                 events: {
                                     dataReceived: function() {
                                        //debugger;
                                         oDialogSuggestions.update();
                                     }
                                 }
                             });
                             oColumnFreightOrder = new UIColumn({label: new Label({text: "Freight Order"}),sortProperty: "FreightOrderDocument", template: new Text({wrapping: false, text: "{settings>FreightOrderDocument}"})});
                             oColumnFreightOrder.data({
                                 fieldName: "FreightOrderDocument"
                             });
                             oTable.addColumn(oColumnFreightOrder);
                             //oColumnCODocument
                        /*      oColumnCODocument = new UIColumn({label: new Label({text: "Consignment Order"}), template: new Text({wrapping: false, text: "{settings>CODocument}"})});
                             oColumnCODocument.data({
                                 fieldName: "CODocument"
                             });
                             oTable.addColumn(oColumnCODocument);    */  
                            
                           /*   oColumnDeliveryDocument = new UIColumn({label: new Label({text: "Delivery Document"}), template: new Text({wrapping: false, text: "{settings>DeliveryDocument}"})});
                             oColumnDeliveryDocument.data({
                                 fieldName: "DeliveryDocument"
                             });
                             oTable.addColumn(oColumnDeliveryDocument);  */
                             //   oColumnCarrier,oColumnShiptoParty,
                             oColumnCarrier = new UIColumn({label: new Label({text: "Carrier"}),sortProperty: "Carrier", template: new Text({wrapping: false, text: "{settings>Carrier}"})});
                             oColumnCarrier.data({
                                 fieldName: "Carrier"
                             });
                             oTable.addColumn(oColumnCarrier); 

                            /*  oColumnShiptoParty = new UIColumn({label: new Label({text: "Ship to Party"}), template: new Text({wrapping: false, text: "{settings>ShiptoParty}"})});
                             oColumnShiptoParty.data({
                                 fieldName: "ShiptoParty"
                             });
                             oTable.addColumn(oColumnShiptoParty);  */

                             //  oColumnCreatedOn, oColumnCreatedBy;
                             oColumnCreatedOn = new UIColumn({label: new Label({text: "Created on"}),sortProperty: "Date", template: new Text({wrapping: false, text: "{path:'settings>Date' , type: 'sap.ui.model.type.Date',formatOptions: { pattern: 'dd.MM.yyyy', UTC: true } }"} )});
                             oColumnCreatedOn.data({
                                 fieldName: "Date"
                             });
                             oTable.addColumn(oColumnCreatedOn); 

                             oColumnCreatedBy = new UIColumn({label: new Label({text: "Created By"}),sortProperty: "CreatedBy", template: new Text({wrapping: false, text: "{settings>CreatedBy}"})});
                             oColumnCreatedBy.data({
                                 fieldName: "CreatedBy"
                             });
                             oTable.addColumn(oColumnCreatedBy); 
                         }     
                         // For Mobile the default table is sap.m.Table
                         if (oTable.bindItems) {  
                             // Bind items to the ODataModel and add columns
                             oTable.bindAggregation("items", {
                                 path: "settings>/freightOrders",
                                 parameters: {
                                    operationMode: "Client"
                                 },
                                 template: new ColumnListItem({
                                     cells: [new Label({text: "{settings>FreightOrderDocument}"})]
                                 }),
                                 events: {
                                     dataReceived: function() {
                                         oDialogSuggestions.update();
                                     }
                                 }
                             });
                             oTable.addColumn(new UIColumn({header: new Label({text: "Freight Order"})}));
                            // oTable.addColumn(new UIColumn({header: new Label({text: "Consignment Order"})}));
                            // oTable.addColumn(new UIColumn({header: new Label({text: "Delivery Document"})}));
                             oTable.addColumn(new UIColumn({header: new Label({text: "Carrier"})}));
                            // oTable.addColumn(new UIColumn({header: new Label({text: "Ship to Party"})}));
                             oTable.addColumn(new UIColumn({header: new Label({text: "Created On"})}));
                             oTable.addColumn(new UIColumn({header: new Label({text: "Created By"})}));
                         }
                         oDialogSuggestions.update();
                         oTable.attachRowsUpdated(CusValueHelpDialog.fnOnFirstTableUpdated , this);
                         oTable.sort(oColumnFreightOrder, SortOrder.Ascending);
                     }.bind(this));     
                     oDialogSuggestions.setTokens(this._oMultiInputWithSuggestions.getTokens());
                     oDialogSuggestions.update();
                     oDialogSuggestions.open();
                 }.bind(this));
                // let _oVH = this.byId("_IDGenValueHelpDialog1");
             
             },
             callValueHelpCos:  function() {
              // debugger;
               // this._oBasicSearchFieldWithSuggestionsCO = new SearchField();
               // this._oBasicSearchFieldWithSuggestionsCO.setPlaceholder("Enter Consignment Order");
                this.pDialogWithSuggestions = this.loadFragment({
                    name: "com.bosch.rb1m.sd.data2mail.sdddata2mail.view.ValueHelpDialogConsignmentOders"
                }).then(function(oDialogSuggestions) {
                    var oFilterBarCO = oDialogSuggestions.getFilterBar(), 
                        oColumnProductCode, oColumnProductName,oColumnFreightOrder,
                        oColumnCarrier,oColumnShiptoParty,
                        oColumnCreatedOn, oColumnCreatedBy;
                    this._oVHDWithSuggestionsCO = oDialogSuggestions;
                    this._oRowsCountCO = 0;
                    this.getView().addDependent(oDialogSuggestions);    

                    var o_IDGenInput1FO = this.byId("_IDGenInput1FO");
                    o_IDGenInput1FO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "FreightOrderDocument",
                               "value1": text,
                               "value2": ""
                           });;
                    });
                    var o_IDMulInputCarrierCO= this.byId("_IDMulInputCarrierCO");
                    o_IDMulInputCarrierCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "Carrier",
                               "value1": text,
                               "value2": ""
                           });
                    });
                    var o_IDMultiInputShiptoPartyCO = this.byId("_IDMulInputShiptoPartyCO");
                    o_IDMultiInputShiptoPartyCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "ShiptoParty",
                               "value1": text,
                               "value2": ""
                           });
                    });
                    var o_IDMultiInputCreatedByCO = this.byId("_IDMulInputCreatedByCO");
                    o_IDMultiInputCreatedByCO.addValidator(function(args){             
                        var text = args.text.toUpperCase() ;
                        var text1 = args.text.toUpperCase() ;
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.EQ,
                               "keyField": "CreatedBy",
                               "value1": text,
                               "value2": ""
                           });
                    });

                    var o_IDMultiInputLifeCycleCO = this.byId("_IDMulInputLifeCycleCO");
                    o_IDMultiInputLifeCycleCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "LifeCycle",
                               "value1": text,
                               "value2": ""
                           });
                    });

                    var o_IDMultiInputPlantExcGroupCO = this.byId("_IDMulInpPlantandExcGrCO");
                    o_IDMultiInputPlantExcGroupCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "OrgUnitGroup",
                               "value1": text,
                               "value2": ""
                           });
                    });

                    var o_IDMultiInputCOType = this.byId("_IDMultiInputCOType");
                    o_IDMultiInputCOType.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "ConsigmentOrderType",
                               "value1": text,
                               "value2": ""
                           });
                    });

                    var o_IDMultiInputPlanningStatusCO = this.byId("_IDMultiInputPlanningStatusCO");
                    o_IDMultiInputPlanningStatusCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "*" + args.text + "*";
                            return new Token({key: text, text: text1}).data("range", {
                               "include": true,
                               "operation": sap.ui.model.FilterOperator.Contains,
                               "keyField": "PlanningStatus",
                               "value1": text,
                               "value2": ""
                           });
                    });

                    var o_IDMulInputCreatedonCO = this.byId("_IDMulInputCreatedonCO");
                    o_IDMulInputCreatedonCO.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "=" + args.text;
                            if(Formatter.isDateValid(args.text))
                            {
                                let validate = Formatter.fnFormatStringDateTime(args.text); 
                                o_IDMulInputCreatedonCO.setValueState(sap.ui.core.ValueState.None);
                               return new Token({key: text, text: text1}).data("range", {
                                   "include": true,
                                   "operation": sap.ui.model.FilterOperator.EQ,
                                   "keyField": "Date",
                                   "value1": validate,
                                   "value2": ""
                               });
                            }
                            else{
                                o_IDMulInputCreatedonCO.setValueState(sap.ui.core.ValueState.Error);
                                o_IDMulInputCreatedonCO.setValueStateText("Invalid date!");
                            }
                    });

                    var o_IDMulInputOrgUnitCO = this.byId("_IDMultiInputOrgUnitCO");
                    o_IDMulInputOrgUnitCO.addValidator(function(args){             
                        var text = args.text;
                        var text1 = "*" + args.text + "*";
                        return new Token({key: text, text: text1}).data("range", {
                           "include": true,
                           "operation": sap.ui.model.FilterOperator.Contains,
                           "keyField": "OrgUnit",
                           "value1": text,
                           "value2": ""
                       });
                    });

                    var o_IDMulInputWareHouseNumber = this.byId("_IDMultiInputWareHouseNumber");
                    o_IDMulInputWareHouseNumber.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "=" + args.text;
                            o_IDMulInputWareHouseNumber.setValueState(sap.ui.core.ValueState.None);
                               return new Token({key: text, text: text1}).data("range", {
                                   "include": true,
                                   "operation": sap.ui.model.FilterOperator.Contains,
                                   "keyField": "WareHouseNumber",
                                   "value1": text,
                                   "value2": ""
                               });
                    });

                    var o_IDMultiInputWareHouseDoor = this.byId("_IDMultiInputWareHouseDoor");
                    o_IDMultiInputWareHouseDoor.addValidator(function(args){             
                            var text = args.text.toUpperCase();
                            var text1 =  args.text.toUpperCase();
                            o_IDMultiInputWareHouseDoor.setValueState(sap.ui.core.ValueState.None);
                               return new Token({key: text, text: text1}).data("range", {
                                   "include": true,
                                   "operation": sap.ui.model.FilterOperator.EQ,
                                   "keyField": "WareHouseDoor",
                                   "value1": text,
                                   "value2": ""
                               });
                    });
                    var o_IDMultiInputWHExcStatus = this.byId("_IDMultiInputWHExcStatus");
                    o_IDMultiInputWHExcStatus.addValidator(function(args){             
                            var text = args.text;
                            var text1 = "=" + args.text;
                            o_IDMultiInputWHExcStatus.setValueState(sap.ui.core.ValueState.None);
                               return new Token({key: text, text: text1}).data("range", {
                                   "include": true,
                                   "operation": sap.ui.model.FilterOperator.Contains,
                                   "keyField": "WareHouseExcStatus",
                                   "value1": text,
                                   "value2": ""
                               });
                    });                   
                    // Set key fields for filtering in the Define Conditions Tab
                    oDialogSuggestions.setRangeKeyFields([{
                        label: "Consignment Order",
                        key: "CODocument",
                        type: "string",
                        typeInstance: new TypeString({}, {
                            maxLength: 20
                        })
                    }]);    
                    // Set Basic Search for FilterBar
                    oFilterBarCO.setFilterBarExpanded(true);
                //     oFilterBarCO.setBasicSearch(this._oBasicSearchFieldWithSuggestionsCO);
                //    // oFilterBarCO.setShowAllFilters(true);
                //     // Trigger filter bar search when the basic search is fired
                //     this._oBasicSearchFieldWithSuggestionsCO.attachSearch(function() {
                //         oFilterBarCO.search();
                //     });   
                    oDialogSuggestions.getTableAsync().then(function (oTable) {    
                        oTable.setModel( this.getModel("settings"));  
                        //oTable.setProperty("threshold", 500);
                        oTable.setSelectionMode(sap.ui.table.SelectionMode.MultiToggle);
                        oTable.setThreshold(15);
                        oTable.setEnableSelectAll(true);
                        oTable.setEnableBusyIndicator(true);
                        //oTable.setTitle("Items");
                        // For Desktop and tabled the default table is sap.ui.table.Table
                        if (oTable.bindRows) {
                            // Bind rows to the ODataModel and add columns
                            oTable.bindAggregation("rows", {
                                path: "settings>/consignmentorders",
                                parameters: {
                                    operationMode: "Client"
                                 },
                                events: {
                                    dataReceived: function() {
                                        oDialogSuggestions.update();
                                    }
                                }
                            });
                            oColumnProductCode = new UIColumn({label: new Label({text: "Consignment Order"}), sortProperty: "CODocument", template: new Text({wrapping: false, text: "{settings>CODocument}"})});
                            oColumnProductCode.data({
                                fieldName: "CODocument"
                            });
                            oTable.addColumn(oColumnProductCode);

                            oColumnFreightOrder = new UIColumn({label: new Label({text: "Freight Order"}), sortProperty: "FreightOrderDocument", template: new Text({wrapping: false, text: "{settings>FreightOrderDocument}"})});
                            oColumnFreightOrder.data({
                                fieldName: "FreightOrderDocument"
                            });
                            oTable.addColumn(oColumnFreightOrder);
     
                        /*     oColumnProductName = new UIColumn({label: new Label({text: "Delivery Document"}), template: new Text({wrapping: false, text: "{settings>DeliveryDocument}"})});
                            oColumnProductName.data({
                                fieldName: "DeliveryDocument"
                            });
                            oTable.addColumn(oColumnProductName);  */

                              //   oColumnCarrier,oColumnShiptoParty,
                              oColumnCarrier = new UIColumn({label: new Label({text: "Carrier"}), sortProperty: "Carrier", template: new Text({wrapping: false, text: "{settings>Carrier}"})});
                              oColumnCarrier.data({
                                  fieldName: "Carrier"
                              });
                              oTable.addColumn(oColumnCarrier); 
 
                              oColumnShiptoParty = new UIColumn({label: new Label({text: "Ship to Party"}), sortProperty: "ShiptoParty", template: new Text({wrapping: false, text: "{settings>ShiptoParty}"})});
                              oColumnShiptoParty.data({
                                  fieldName: "ShiptoParty"
                              });
                              oTable.addColumn(oColumnShiptoParty); 
 
                              //  oColumnCreatedOn, oColumnCreatedBy;
                              oColumnCreatedOn = new UIColumn({label: new Label({text: "Created on"}), sortProperty: "Date", template: new Text({wrapping: false, text: "{path:'settings>Date' , type: 'sap.ui.model.type.Date',formatOptions: { pattern: 'dd.MM.yyyy', UTC: true } }"} )});
                              oColumnCreatedOn.data({
                                  fieldName: "Date"
                              });
                              oTable.addColumn(oColumnCreatedOn); 
 
                              oColumnCreatedBy = new UIColumn({label: new Label({text: "Created By"}),sortProperty: "CreatedBy", template: new Text({wrapping: false, text: "{settings>CreatedBy}"})});
                              oColumnCreatedBy.data({
                                  fieldName: "CreatedBy"
                              });
                              oTable.addColumn(oColumnCreatedBy); 
                        }    

                        // For Mobile the default table is sap.m.Table
                        if (oTable.bindItems) {
                            // Bind items to the ODataModel and add columns
                            oTable.bindAggregation("items", {
                                path: "settings>/consignmentorders",
                                parameters: {
                                    operationMode: "Client"
                                 },
                                template: new ColumnListItem({
                                    cells: [new Label({text: "{settings>CODocument}"})]
                                }),
                                events: {
                                    dataReceived: function() {
                                        oDialogSuggestions.update();
                                    }
                                }
                            });
                            oTable.addColumn(new MColumn({header: new Label({text: "Consignment Order"})}));
                            oTable.addColumn(new MColumn({header: new Label({text: "Freight Order"})}));
                            //oTable.addColumn(new MColumn({header: new Label({text: "Delivery Document"})}));
                            oTable.addColumn(new UIColumn({header: new Label({text: "Carrier"})}));
                            oTable.addColumn(new UIColumn({header: new Label({text: "Ship to Party"})}));
                            oTable.addColumn(new UIColumn({header: new Label({text: "Created On"})}));
                            oTable.addColumn(new UIColumn({header: new Label({text: "Created By"})}));
                        }
                        oDialogSuggestions.update();
                        //Initial sorting               
                        oTable.sort(oColumnProductCode, SortOrder.Ascending);
                        oTable.attachRowsUpdated(CusValueHelpDialog.fnOnFirstTableUpdated , this);
                    }.bind(this));  
                  //  oDialogSuggestions.setTokens(1);
                    oDialogSuggestions.setTokens(this._oMultiInputWithSuggestionsCO.getTokens());
                    oDialogSuggestions.update();
                    oDialogSuggestions.open();
                    
                }.bind(this));
            },
            fnGetCoTokens: function(){
                const a = this._oMultiInputWithSuggestionsCO.getTokens();
                if(a.length >0)
                {
                    let b = a;
                    let oTokens_1 = [];
                    for(let i = 0; i< a.length; i++)
                    {
                        var oToken1 = new Token({
                            key: a[i].getKey(),
                            text: a[i].getKey()
                        }).data("range", {
                            "include": true,
                            "operation": sap.ui.model.FilterOperator.Contains,
                            "keyField": "CODocument",
                            "value1": a[i].getKey(),
                            "value2": ""
                        });
                        oTokens_1.push(oToken1);
                    }                                      
                    b = oTokens_1;
                    return b;
                }
                
            },
            fnGetFoTokens: function(){
                const a = this._oMultiInputWithSuggestions.getTokens();
                let c = [];
                if(a.length >0)
                {
                    let b = a;
                    for(let i = 0; i < a.length; i++)
                    {
                        let oToken1 = new Token({
                            key: a[i].getKey(),
                            text: a[i].getKey()
                        }).data("range", {
                            "include": true,
                            "operation": sap.ui.model.FilterOperator.Contains,
                            "keyField": "FreightOrderDocument",
                            "value1": a[i].getKey(),
                            "value2": ""
                        });;
                        c.push(oToken1);
                    }
           
                    b = c;
                    return b;
                }
                
            },
            onValueHelpWithAfterOpenCo : function(oEvent){
                var o_IDMultiInputFO_1 = this.byId("_IDGenInput1FO");
                const aTokensFO_1 = this.fnGetFoTokens();
                let aTokensFO_2 = [];
                var oToken1 = aTokensFO_1;
                aTokensFO_2 = oToken1;     
                o_IDMultiInputFO_1.setTokens([]); 
                o_IDMultiInputFO_1.setTokens(aTokensFO_2);  

                var o_IDMultiInputCreatedon = this.byId("_IDMulInputCreatedonCO");
                this._o_IDMultiInputCreatedon = o_IDMultiInputCreatedon;
                let abTokens = Formatter.fnInitDateToken();
                this._o_IDMultiInputCreatedon.setTokens(abTokens);

                this._oVHDWithSuggestionsCO.update();
            },
            onValueHelpWithAfterOpenFo : function(oEvent){
                var o_IDMultiInputCO_1 = this.byId("_IDMultiInputCO");
                const aTokensCO_1 = this.fnGetCoTokens();
                let aTokensCO_2 = [];
                var oToken1 = aTokensCO_1;
                aTokensCO_2 = oToken1;     
                o_IDMultiInputCO_1.setTokens([]);  
                o_IDMultiInputCO_1.setTokens(aTokensCO_2);  
                var o_IDMultiInputCreatedon = this.byId("_IDMultiInputCreatedon");
                this._o_IDMultiInputCreatedon = o_IDMultiInputCreatedon;
                let abTokens = Formatter.fnInitDateToken();
                this._o_IDMultiInputCreatedon.setTokens(abTokens);
                this._oVHDWithSuggestions.update();
            },
            onValueHelpWithOkPressFo: function (oEvent) {
               // debugger;
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, true);
                var aTokens = oEvent.getParameter("tokens");
                
                for(var i =0;i<aTokens.length;i++)
                {
                    aTokens[i].setText(aTokens[i].getKey());
                }
                if( aTokens.length >0)
                {
                    this.getModel("settings").setProperty("/coEnable", false)
                }
                else { this.getModel("settings").setProperty("/coEnable", true) }
                this._oMultiInputWithSuggestions.setTokens(aTokens);
                this.onCboxMultiInputFosChange(aTokens);
                this._oMultiInputWithSuggestions.setValue(""); 
                this._oMultiInputWithSuggestions.setValueState(sap.ui.core.ValueState.None);
                this._oVHDWithSuggestions.close();             
            },
            onValueHelpWithOkPressCo: function (oEvent) {
               // debugger;
                var aTokens = oEvent.getParameter("tokens");
                for(var i =0;i<aTokens.length;i++)
                {
                    aTokens[i].setText(aTokens[i].getKey());
                }
                if(aTokens.length>0)
                {
                    this.getModel("settings").setProperty("/foEnable", false)
                }
                else { this.getModel("settings").setProperty("/foEnable", true) }
                this._oMultiInputWithSuggestionsCO.setTokens(aTokens);
                this.onCboxMultiInputCosChange(aTokens);
                this._oMultiInputWithSuggestionsCO.setValueState(sap.ui.core.ValueState.None);               
                this._oMultiInputWithSuggestionsCO.setValue(""); 
                this._oVHDWithSuggestionsCO.close();           
            },
            onCboxMultiInputFosChange: function (aTokens) {
                /* Module filter */
                    var oMultiInputCOs = this.getView().byId("multiInputCos");
                    var aTokensFO = aTokens;
                    this.aTokensFOArr = aTokensFO;
                    var aTokensCO = oMultiInputCOs.getTokens();
                    let aFilter = [];   
                    aTokensCO = oMultiInputCOs.getTokens();
                    if (aTokensFO .length > 0)
                    {
                      for(var i =0;i<aTokensFO.length;i++)
                      {
                        if(aTokensFO[i]){
                            aTokensFO[i].setText(aTokensFO[i].getKey());
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                            );
                        }
                      }
                    }      
                    if (aTokensCO .length > 0)
                    {
                      for(var i =0;i<aTokensCO.length;i++)
                      {
                        if(aTokensCO[i]){
                            aTokensCO[i].setText(aTokensCO[i].getKey());
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, aTokensCO[i].getKey())
                            );
                        }
                      }
                    }      
                    this.fnGetOutputType(aFilter);   
                    this.fnStandardText(this._fnFilterGetTokens());                                         
            },         
            onValueHelpWithCancelPressFo: function () {
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                var oMultiInputCOs = this.getView().byId("multiInputCos");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                this.setBusy(false);
                this._oVHDWithSuggestions.close();
            },
            onValueHelpWithAfterCloseFo: function () {
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                var oMultiInputCOs = this.getView().byId("multiInputCos");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                this.setBusy(false);               
                this._oVHDWithSuggestions.destroy();
            },
            onValueHelpWithCancelPressCo: function () {
                this.setBusy(false);
                var oMultiInputCOs = this.getView().byId("multiInputCos");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, false);
                this._oVHDWithSuggestionsCO.close();
            },
            onValueHelpWithAfterCloseCo: function () {
                var oMultiInputCOs = this.getView().byId("multiInputCos");
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOs, false);
                this.setBusy(false);
                this._oVHDWithSuggestionsCO.destroy();
            },          
            onFOChange:function (oEvent) {
              //  debugger;
                this.setBusy(true);
                var oMultiInputCos = this.getView().byId("multiInputCos");
                //multiInputFOs
                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                var sCurrTextValue = oEvent.getSource().getValue();
                let aFilter = [];     
                if(sCurrTextValue.length > 0)
                {
                    this.getModel("settings").setProperty("/coEnable", false);
                }
                else{ this.getModel("settings").setProperty("/coEnable", true); }
                if(sCurrTextValue.length >= 10)
                {
                    sCurrTextValue = sCurrTextValue.trim();
                    let aFilter = [];   
                    aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, sCurrTextValue)
                            );    
                    this.getService().getFreightOrder(aFilter).then(
                        function (oData) {                                                    
                            if(oData.results.length == 1){
                               // debugger;

                                this.getView().getModel("settings").setProperty("/freightOrders", []);
                                this.getView().getModel("settings").setProperty("/freightOrders", oData.results);
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                                this.getView().getModel("settings").setProperty("/consignmentorders", []);
                                this._oMultiInputWithSuggestions.setValueState(sap.ui.core.ValueState.None);
                                var oToken1 = new Token({
                                    key: oData.results[0].FreightOrderDocument,
                                    text: oData.results[0].FreightOrderDocument
                                });                              
                                this._oMultiInputWithSuggestions.addToken(oToken1);
                                this._oMultiInputWithSuggestions.setValue("");
                                let aFilter = [];   
                                aFilter.push(
                                            //FreightOrderDocument
                                            new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, oData.results[0].FreightOrderDocument)
                                        );                       
                                this.fnGetOutputType(this._fnFilterGetTokens());
                                this.fnStandardText(this._fnFilterGetTokens());
                            }
                            else  if(oData.results.length > 1){
                                this.getModel("settings").setProperty("/freightOrders", []);
                                this.getModel("settings").setProperty("/freightOrders", oData.results);
                                this.getModel("settings").setProperty("/consignmentorders", []);
                                this._oMultiInputWithSuggestions.setValueState(sap.ui.core.ValueState.None);
                                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                                //this.getModel("settings").setProperty("/freightOrders", oData);                  
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                                this.callValueHelpFos();
                                this._oMultiInputWithSuggestions.setValue("");
                            }   
                            else{
                                this._oMultiInputWithSuggestions.setValueState("Error");
                                this._oMultiInputWithSuggestions.setShowValueStateMessage(true);
                                //this._oMultiInputWithSuggestions.setValueStateText();
                                var _message = this.getResourceBundle().getText("dialog.error.FreightOrderNumber.Invalid");
                                this._oMultiInputWithSuggestions.setValueStateText(_message);
                                var oMultiInputFOs = this.getView().byId("multiInputFOs");
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputFOs, false);
                                this.setBusy(false);
                                 sap.m.MessageBox.show(_message, {
                                     icon: sap.m.MessageBox.Icon.ERROR,
                                     title: "Error"
                                   });  
                            }
                        }.bind(this),
                        function (oError) {
                           this._oMultiInputWithSuggestions.setValue(""); 
                           this.setBusy(false);
                        }.bind(this)
                    ); 
                    }
                    else{ 
                        this.setBusy(false); 
                        this._oMultiInputWithSuggestions.setValueState(sap.ui.core.ValueState.None);
                    }
            }, 
            onCOChange:function (oEvent) {
               // debugger;
                this.setBusy(true);
                var sCurrTextValue = oEvent.getSource().getValue();
                let aFilter = [];  
                if(sCurrTextValue.length > 0)
                {
                    this.getModel("settings").setProperty("/foEnable", false);

                }
                else{
                    this.getModel("settings").setProperty("/foEnable", true);
                }  

                if(sCurrTextValue.length >= 8)
                {
                    sCurrTextValue = sCurrTextValue.trim();
                    let aFilter = [];   
                    aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, sCurrTextValue)
                            );
    
                    this.getService().getConsignmentOrder(aFilter).then(
                        function (oData) {        
                                                 
                            if(oData.results.length == 1){
                                this.getModel("settings").setProperty("/consignmentorders", oData.results);
                                this.getModel("settings").setProperty("/freightOrders", []);
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                               // debugger;
                                this._oMultiInputWithSuggestionsCO.setValueState(sap.ui.core.ValueState.None);
                                var oToken1 = new Token({
                                    key: oData.results[0].CODocument,
                                    text: oData.results[0].CODocument
                                });
                              
                                this._oMultiInputWithSuggestionsCO.addToken(oToken1);
                                this._oMultiInputWithSuggestionsCO.setValue("");
                                let aFilter = [];   
                                aFilter.push(
                                            //FreightOrderDocument
                                            new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, oData.results[0].CODocument)
                                        );   
                                                
                                this.fnGetOutputType(this._fnFilterGetTokens());
                                this.fnStandardText( this._fnFilterGetTokens() );
                            }
                            else if(oData.results.length > 1)
                            {
                                this.getModel("settings").setProperty("/consignmentorders", oData.results);
                                this.getView().getModel("settings").setProperty("/freightOrders", []);
                                this._oMultiInputWithSuggestionsCO.setValueState(sap.ui.core.ValueState.None);
                                var oMultiInputCos = this.getView().byId("multiInputCos");
                                //this.getModel("settings").setProperty("/consignmentorders", oData);                  
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCos, false);
                                this.callValueHelpCos();
                                this._oMultiInputWithSuggestionsCO.setValue("");
                            }
                            else{

                                this._oMultiInputWithSuggestionsCO.setValueState("Error");
                                this._oMultiInputWithSuggestionsCO.setShowValueStateMessage(true);
                                //this._oMultiInputWithSuggestionsCO.setValueStateText();
                                var _message = this.getResourceBundle().getText("dialog.error.ConsignmentNumber.Invalid");
                                this._oMultiInputWithSuggestionsCO.setValueStateText(_message);
                                var oMultiInputCos = this.getView().byId("multiInputCos");
                                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCos, false);
                                this.setBusy(false);
                                sap.m.MessageBox.show(_message, {
                                    icon: sap.m.MessageBox.Icon.ERROR,
                                    title: "Error"
                                   });  
                            }
                        }.bind(this),
                        function (oError) {
                           this._oMultiInputWithSuggestionsCO.setValue(""); 
                           this.setBusy(false);
                        }.bind(this)
                        ); 
                    }
                    else{
                         this.setBusy(false); 
                         this._oMultiInputWithSuggestionsCO.setValueState(sap.ui.core.ValueState.None);
                        }
            }, 
            onTokenUpdate : function(oEvent){
               // debugger;
                var oIDGenPanel1= this.getView().byId("_IDGenPanel1");
                var oMultiInputFos = this.getView().byId("multiInputFOs");
                var oMultiInputCos = this.getView().byId("multiInputCos");
                var aTokensFO = oMultiInputFos.getTokens();
                var aTokensCO = oMultiInputCos.getTokens();
               var oID = oEvent.getParameters().id;
               if( oID.includes("multiInputFOs") ) 
               {
                 this.fnSetBusyIndicatorOnDetailControls(oMultiInputFos, true);
                 if(oEvent.mParameters.type = 'removed')
                 {
                    //delete aTokensFO[oEvent.mParameters.removedTokens];
                    for(var i =0;i<aTokensFO.length;i++)
                    {
                        for(var a =0;a<oEvent.mParameters.removedTokens.length;a++)
                        {
                            if(aTokensFO[i] == oEvent.mParameters.removedTokens[a])
                            {
                                delete aTokensFO[i];
                            }
                        }
                    }
                 }
               } 
               else if( oID.includes("multiInputCos") ) {
                this.fnSetBusyIndicatorOnDetailControls(oMultiInputCos, true);
                    if(oEvent.mParameters.type = 'removed')
                    {
                        for(var i =0;i<aTokensCO.length;i++)
                        {
                            for(var a =0;a<oEvent.mParameters.removedTokens.length;a++)
                            {
                                if(aTokensCO[i] == oEvent.mParameters.removedTokens[a])
                                {
                                    delete aTokensCO[i];
                                }
                            }
                        }
                    }
               } 
                this.getModel("settings").setProperty("/outputtypes", []);
                this.getModel("settings").setProperty("/emailtexts", []);
                var x = this.getView().byId("RB1_Predf").getSelected()
                var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                var sHtmlValue = '';
                if(x==true)
                {
                    _oRtxt.setValue(sHtmlValue);
                }
                let aFilter = [];  
                let flag = "" ; 
                if (aTokensCO.length > 0)
                {   
                    flag = "" ;
                    for(var i =0;i<aTokensCO.length;i++)
                        {
                            if(aTokensCO[i]){
                                this.getModel("settings").setProperty("/foEnable", false);          
                                flag = "X";         
                                break;
                            }
                        }  
                        if(flag == "")
                            this.getModel("settings").setProperty("/foEnable", true);
                        
                    for(var i =0;i<aTokensCO.length;i++)
                    {
                        if(aTokensCO[i])
                        {
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, aTokensCO[i].getKey())
                            );
                        }
                    }
                }
                else {   this.getModel("settings").setProperty("/foEnable", true); }
                if (aTokensFO.length > 0)
                {
                    flag = "" ;
                    for(var i =0;i<aTokensFO.length;i++)
                    {
                        if(aTokensFO[i]){
                            this.getModel("settings").setProperty("/coEnable", false);          
                            flag = "X";         
                            break;
                        }
                    }  
                    if(flag == "")
                        this.getModel("settings").setProperty("/coEnable", true);  

                    for(var i =0;i<aTokensFO.length;i++)
                    {
                        if(aTokensFO[i])
                        {
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                            );
                        } 
                    }
                }
                else{ this.getModel("settings").setProperty("/coEnable", true);}
                if( oID.includes("multiInputFOs") ) 
                {                   
                    if(aFilter.length >=1)
                    {
                        this.getService().getFreightOrder(aFilter).then(
                            function (oData) {        
                                this.getModel("settings").setProperty("/freightOrders", []);
                                this.getModel("settings").setProperty("/freightOrders", oData.results);
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                                aFilter =  this._fnFilterGetTokens();
                                this.fnGetOutputType(aFilter);
                                this.fnStandardText( this._fnFilterGetTokens() );
                            }.bind(this),
                            function (oError) {
                                this._oMultiInputWithSuggestions.setValue("");                               
                            }.bind(this)
                        ); 
                    }   
                    else{
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                    }
                } 
                else if( oID.includes("multiInputCos") )
                {
                    if(aFilter.length >=1)
                    {
                        this.getService().getConsignmentOrder(aFilter).then(
                            function (oData) {        
                                
                               // debugger;
                                this.getModel("settings").setProperty("/consignmentorders", []);
                                this.getModel("settings").setProperty("/consignmentorders", oData.results);
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                                this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                                this.fnGetOutputType(aFilter);
                                this.fnStandardText( this._fnFilterGetTokens() );
                            }.bind(this),
                            function (oError) {
                                this._oMultiInputWithSuggestions.setValue("");                               
                            }.bind(this)
                        ); 
                    }   
                    else{
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                        this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                    }
                }       
                if(aTokensCO.length <= 0 && aTokensFO.length <= 0)
                {
                    this.getModel("settings").setProperty("/outputtypes", []);
                    this.getModel("settings").setProperty("/emailtexts", []);
                    var x = this.getView().byId("RB1_Predf").getSelected()
                    var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                    var sHtmlValue = '';
                    if(x==true)
                    {
                        _oRtxt.setValue(sHtmlValue);
                    }
                    this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputCos"), false);
                    this.fnSetBusyIndicatorOnDetailControls(this.getView().byId("multiInputFOs"), false);
                }               
            },
            _fnCheckInputFoCo: function(){
                let l = true;
                var oMultiInputFos = this.getView().byId("multiInputFOs");
                var oMultiInputCos = this.getView().byId("multiInputCos");
                var aTokensFO = oMultiInputFos.getTokens();
                var aTokensCO = oMultiInputCos.getTokens();
                if (aTokensCO.length == 0 && aTokensFO.length == 0)
                {
                    l = false;
                }
                return l;
            },
            _fnFilterGetTokens: function(){
                var oMultiInputFos = this.getView().byId("multiInputFOs");
                var oMultiInputCos = this.getView().byId("multiInputCos");
                var aTokensFO = oMultiInputFos.getTokens();
                var aTokensCO = oMultiInputCos.getTokens();
                let aFilter = [];   
                if (aTokensCO.length > 0)
                {
                    for(var i =0;i<aTokensCO.length;i++)
                    {
                        if(aTokensCO[i])
                        {
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("CODocument", sap.ui.model.FilterOperator.EQ, aTokensCO[i].getKey())
                            );
                        }
                    }
                }
                if (aTokensFO.length > 0)
                {
                    for(var i =0;i<aTokensFO.length;i++)
                    {
                        if(aTokensFO[i])
                        {
                            aFilter.push(
                                //FreightOrderDocument
                                new sap.ui.model.Filter("FreightOrderDocument", sap.ui.model.FilterOperator.EQ, aTokensFO[i].getKey())
                            );
                        }
                    }
                }
                return aFilter;
            },
            _fnFilterOutputType: function(aTokensFO,aTokensCO){
               // return new Promise((resolve, reject) => {
                 var oDataOutPut = this.getModel("settings").getProperty("/outputtypes");
                 var oDataOutPutF = [];
                // debugger;
                    if (aTokensFO.length > 0 && oDataOutPut)
                    {
                        for(var i =0; i<aTokensFO.length; i++)
                        {
                            for(var a=0; a<oDataOutPut.length; a++)
                            {
                                if(aTokensFO[i])
                                {
                                    if(aTokensFO[i].getKey() == oDataOutPut[a].FreightOrderDocument)
                                    {
                                        oDataOutPutF.push(oDataOutPut[a]);
                                    }
                                }
                            }
                        }
                    }
                    if (aTokensCO.length > 0 && oDataOutPut)
                    {
                        for(var i =0;i<aTokensCO.length;i++)
                        {
                            for(var a=0;a<oDataOutPut.length;a++)
                            {
                                if(aTokensCO[i]){
                                    if(aTokensCO[i].getKey() == oDataOutPut[a].CODocument)
                                    {
                                        oDataOutPutF.push(oDataOutPut[a]);
                                    }
                                }
                            }
                        }
                    }
                //});
                  if(oDataOutPutF){
                    this.getModel("settings").setProperty("/outputtypes", Formatter.fnRemoveArrDuplicates(oDataOutPutF));
                  }
                  else{ this.getModel("settings").setProperty("/outputtypes",[]);}
            },
            onFilterBarWithSearchFo: function (oEvent) {
                //var sSearchQuery = this._oBasicSearchFieldWithSuggestions.getValue();
                var aSelectionSet = oEvent.getParameter("selectionSet");
                var aFilters = [];                    
                for(var b=0;b<aSelectionSet.length;b++ )
                {
                    let oControl = aSelectionSet[b];
                    let aTokens =  oControl.getTokens();
                    let aFilter = {};
                    if(b==4)
                     {  
                        
                        for(let i=0;i<aTokens.length;i++)
                        {
                            let oToken = aTokens[i];
                            let oRange = oToken.data("range");
                                                 
                            if(oToken.data("range")) {
                               
                                let sFrom = oRange.value1;
                                let sTo = oRange.value2;      
                                if(sFrom && sTo){
                                    let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                    let a2 = Formatter.formatOdataDateTimeZone(sTo);
                                    aFilter =  new sap.ui.model.Filter({
                                        path: "Date",
                                        operator: oRange.operation,
                                        value1: a1,
                                        value2: a2
                                    });
                                }
                                else
                                {
                                   
                                    let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                    if(a1)
                                    {
                                        aFilter =  new sap.ui.model.Filter({
                                            path: "Date",
                                            operator: oRange.operation,
                                            //value1: ODataUtils.formatValue(sFrom, "Edm.DateTime")
                                            value1: a1
                                        });
                                    }
                                }           
                            }
                            else{
                               
                                let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                if(a1)
                                {
                                    aFilter =  new sap.ui.model.Filter({
                                        path: "Date",
                                        operator: oRange.operation,
                                        value1: a1
                                    });
                                }
                            }
                            aFilters.push(aFilter);
                        }
                    }
                    else{
                       
                        for(let i=0;i<aTokens.length;i++)
                            {
                                let oToken = aTokens[i];
                                var oProperties = oToken.data("range");
                                let aFilter = {};
                                
                                    if(oToken.data("range")) {
                                        var oRange = oToken.data("range");
                                         aFilter =  new sap.ui.model.Filter({
                                            path: oControl.getName(),
                                            operator: oRange.exclude? "NE" : oRange.operation,
                                            value1: oRange.value1,
                                            value2: oRange.value2
                                        });
                                    }
                                    else {
                                        aFilter = new sap.ui.model.Filter({
                                            path: oControl.getName(),
                                            operator: sap.ui.model.FilterOperator.EQ,
                                            value1: oToken.getKey()
                                        });					
                                    }			
                                    aFilters.push(aFilter);
                            }
                    }                   
                }     
                this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog1"), true);
                this.getService().getFreightOrder(aFilters).then(
                    function (oData) {      
                        this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog1"), false); 
                        var oSettingsModel =  this.getModel("settings");
                        oSettingsModel.setProperty("/freightOrders", []);
                        oSettingsModel.setProperty("/freightOrders", oData.results);
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  oData.__count);  
                        //for testing purpose
                       /*var data1 = [];
                        var data = new Array();
                        data.FreightOrderDocument = '6100001377';
                        data.DeliveryDocument= '1239663276';
                        data.FreightOrderUnit = '4100003342';
                        data.CODocument = '0050000230';
                        data.Date = '20241212000000';
                        data1.push(data); 
                        data = new Array();
                        data.FreightOrderDocument = '6100001378';
                        data.DeliveryDocument= '1239663278';
                        data.FreightOrderUnit = '4100003348';
                        data.CODocument = '0050000238';
                        data.Date = '20241218000000';
                        data1.push(data);                        
                        oSettingsModel.setProperty("/freightOrders", data1);
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  2); */
                        //end of test
                        var oVHD = this._oVHDWithSuggestions;
                        oVHD.getTableAsync().then(function (oTable) {                
                            oVHD.update();
                            });       
                    }.bind(this),
                    function (oError) {
                        this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog1"), false);
                    }.bind(this)
                );
            },
            onFilterBarWithSearchCo: function (oEvent) {
                //debugger;
                //var sSearchQuery = this._oBasicSearchFieldWithSuggestionsCO.getValue();
                var aSelectionSet = oEvent.getParameter("selectionSet");
                var aFilters = [];                    
                for(var b=0;b<aSelectionSet.length;b++ )
                {
                    let oControl = aSelectionSet[b];
                    let aTokens =  oControl.getTokens();
                    let aFilter = {};
                    if(b==4)
                     {  
                        for(let i=0;i<aTokens.length;i++)
                        {
                            let oToken = aTokens[i];
                            let oRange = oToken.data("range");
                                                 
                            if(oToken.data("range")) {
                               
                                let sFrom = oRange.value1;
                                let sTo = oRange.value2;      
                                if(sFrom && sTo){
                                    let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                    let a2 = Formatter.formatOdataDateTimeZone(sTo);
                                    aFilter =  new sap.ui.model.Filter({
                                        path: "Date",
                                        operator: oRange.operation,
                                        value1: a1,
                                        value2: a2
                                    });
                                }
                                else
                                {                                 
                                    let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                    aFilter =  new sap.ui.model.Filter({
                                        path: "Date",
                                        operator: oRange.operation,
                                        //value1: ODataUtils.formatValue(sFrom, "Edm.DateTime")
                                        value1: a1
                                    });
                                }               
                            }
                            else{                              
                                let a1 = Formatter.formatOdataDateTimeZone(sFrom);
                                aFilter =  new sap.ui.model.Filter({
                                    path: "Date",
                                    operator: oRange.operation,
                                    value1: a1
                                });
                            }
                            aFilters.push(aFilter);
                        }
                    }
                    else{                                            
                        for(let i=0;i<aTokens.length;i++)
                            {
                                let oToken = aTokens[i];
                                var oProperties = oToken.data("range");
                                let aFilter = {};
                                
                                    if(oToken.data("range")) {
                                        var oRange = oToken.data("range");
                                         aFilter =  new sap.ui.model.Filter({
                                            path: oControl.getName(),
                                            operator: oRange.exclude? "NE" : oRange.operation,
                                            value1: oRange.value1,
                                            value2: oRange.value2
                                        });
                                    }
                                    else {
                                        aFilter = new sap.ui.model.Filter({
                                            path: oControl.getName(),
                                            operator: sap.ui.model.FilterOperator.EQ,
                                            value1: oToken.getKey()
                                        });					
                                    }			
                                    aFilters.push(aFilter);
                            }
                    }                   
                }    
               /*  if(sSearchQuery)
                {
                    aFiltersClients.push(new Filter({
                        filters: [
                            new Filter({ path: "CODocument", operator: FilterOperator.Contains, value1: sSearchQuery }),
                            new Filter({ path: "FreightOrderDocument", operator: FilterOperator.Contains, value1: sSearchQuery }),
                        ],
                        and: false
                    }));
                } */
                this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog2"), true);
                this.getService().getConsignmentOrder(aFilters).then(
                    function (aData) {            
                        this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog2"), false);                      
                        this.getModel("settings").setProperty("/consignmentorders", aData.results);
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                        this.getModel("settings").setProperty("/FieldsSetInlineCount",  aData.__count);  
                      //  this._filterTableWithSuggestionsCoClient(aFilters);
                      //for testing purpose.
                       /*var aData1 = [];
                       var data = new Array();
                       data.FreightOrderDocument = '6100001377';
                       data.CODocument = '0050000230';
                       data.deliverydocument = '4100003342' ;
                       aData1.push(data);

                       data = new Array();
                       data.FreightOrderDocument = '6100001300';
                       data.CODocument = '005000811';
                       data.deliverydocument = '4100003342' ;
                       aData1.push(data);
                       this.getModel("settings").setProperty("/consignmentorders", aData1);  
                       this.getModel("settings").setProperty("/FieldsSetInlineCount",  0);     
                       this.getModel("settings").setProperty("/FieldsSetInlineCount", 2);   */
                      //end of test  
                     var oVHD = this._oVHDWithSuggestionsCO;
                     oVHD.getTableAsync().then(function (oTable) {                
                        oVHD.update();
                        });
                    }.bind(this),
                    function (oError) {  
                        this.fnSetBusyIndicatorOnDetailControls(this.byId("_IDGenValueHelpDialog2"), false); 
                     }.bind(this)
                );
            },
            _filterTableWithSuggestionsFo: function (oFilter) {
                var oVHD = this._oVHDWithSuggestions;
                oVHD.getTableAsync().then(function (oTable) {                
                    oVHD.update();
                });
            },
             _filterTableWithSuggestionFoClient : function(oFilter){
                return new Promise((resolve, reject) => {
                    var oVHD = this._oVHDWithSuggestions;
                    this._oRowsCountFO = 0;
                    oVHD.getTableAsync().then(function (oTable) {
                        if (oTable.bindRows) {
                            var oBinding =  oTable.getBinding("rows");
                            oBinding.attachChange(function(sReason) {
                                this._oRowsCountFO = oBinding.getLength();
                                resolve(this._oRowsCountFO );
                            });
                            oTable.getBinding("rows").filter(oFilter);
                        }
                        if (oTable.bindItems) {
                            oTable.getBinding("items").filter(oFilter);
                            //this._oRowsCountFO =  oTable.getBinding("items");
                            var oBinding =  oTable.getBinding("items");
                            oBinding.attachChange(function(sReason) {
                                this._oRowsCountFO = oBinding.getLength();
                                resolve(this._oRowsCountFO );
                            });
                        }
                        oVHD.update();
                     
                        //debugger;
                    });
                });                               
            },
            _filterTableWithSuggestionsCo: function (oFilter) {
                var oVHD = this._oVHDWithSuggestionsCO;
                oVHD.getTableAsync().then(function (oTable) {
                
                    oVHD.update();
                });
            },
            _filterTableWithSuggestionsCoClient: function (oFilter) {
               return new Promise((resolve, reject) => {
                    var oVHD = this._oVHDWithSuggestionsCO;
                    this._oRowsCountCO = 0;
                        oVHD.getTableAsync().then(function (oTable) {
                            if (oTable.bindRows) {
                                var oBinding =  oTable.getBinding("rows");
                                oBinding.attachChange(function(sReason) {
                                    this._oRowsCountCO = oBinding.getLength();
                                    resolve(this._oRowsCountCO );
                                });
                                oTable.getBinding("rows").filter(oFilter);
                            }
                            if (oTable.bindItems) {
                                var oBinding =  oTable.getBinding("items");
                                oBinding.attachChange(function(sReason) {
                                    this._oRowsCountCO = oBinding.getLength();
                                    resolve(this._oRowsCountCO );
                                });
                                oTable.getBinding("items").filter(oFilter);

                            }
                            oVHD.update();
                        
                           // debugger;
                        });
                });
            },
            _fnHandleSuccessSave: function (oOdata) {
                this.setBusy(false);
                sap.m.MessageBox.show("Record Updated Successfully!", {
                    icon: sap.m.MessageBox.Icon.SUCCESS,
                    title: "Success"
                });
                setTimeout(function () {
                    this.onEditBack();
                }.bind(this), 1000);
            },
            _fnHandleErrorSave: function (error) {
                this.setBusy(false);
                var message = "Error in Save Operation";
                sap.m.MessageBox.show(message, {
                    icon: sap.m.MessageBox.Icon.ERROR,
                    title: "Error"
                });
            },
            _fnGetFOSubmit: function(){
                var _payload = [];
                var oMultiInputFos = this.getView().byId("multiInputFOs");
                var aTokensFO = oMultiInputFos.getTokens();
                let uniqueArr = [];    
                if(aTokensFO.length > 0)
                 {
                    for( let i = 0; i < aTokensFO.length; i++)
                    {  
                        var _oRow1 = {
                            "FreightOrderDocument": aTokensFO[i].getKey(),
                            "FreightOrderUnit":"",
                            "CODocument":"",
                            "DeliveryDocument":""
                        };
                        if (uniqueArr.indexOf(_oRow1) === -1) {
                            uniqueArr.push(_oRow1);
                        }
                    }    
                 }
                 var _oRow = {};
                if(uniqueArr.length > 0)
                {
                    for( let i = 0; i < uniqueArr.length; i++)
                    {
                        _oRow = {
                            "FreightOrderDocument": uniqueArr[i].FreightOrderDocument,
                            "FreightOrderUnit":uniqueArr[i].FreightOrderUnit,
                            "CODocument":uniqueArr[i].CODocument,
                            "DeliveryDocument":uniqueArr[i].DeliveryDocument
                        };
                        _payload.push(_oRow);
                    }
                }                
                return _payload;
            },
            _fnGetCOSubmit: function(){
                var _payload = [];
                var oMultiInputCos = this.getView().byId("multiInputCos");
                var aTokensCO = oMultiInputCos.getTokens();
                let uniqueArr = [];    
                if(aTokensCO.length > 0 )            
                 {
                    for( let i = 0; i < aTokensCO.length; i++)
                    {            
                        var _oRow11 = {
                            "FreightOrderDocument": "",
                            "CODocument": aTokensCO[i].getKey() ,
                            "Partner":"",
                            "DocumentCategory": "",
                            "COCarrier": "",
                            "UserID": "",
                            "DeliveryDocument":"",
                            "DeliveryDocumentItem": 0,
                        };
                        if (uniqueArr.indexOf(_oRow11) === -1) {
                          uniqueArr.push(_oRow11);
                        }
                    }                                          
                 }              
                var _oRow = {};
                if(uniqueArr.length > 0)
                {
                    for( let i = 0; i < uniqueArr.length; i++)
                    {
                        _oRow = {
                            "FreightOrderDocument": uniqueArr[i].FreightOrderDocument,
                            "CODocument":uniqueArr[i].CODocument,
                            "Partner":"",
                            "DocumentCategory": "",
                            "COCarrier": "",
                            "UserID": "",
                            "DeliveryDocument":uniqueArr[i].DeliveryDocument,
                            "DeliveryDocumentItem": 0,
                        };
                        _payload.push(_oRow);
                    }
                } 
                return _payload;
            },
            _fnGetCOSubmit_2: function(oData_2){
                var _payload = [];
                let uniqueArr = [];    
                    for( let i = 0; i < oData_2.length; i++)
                    {            
                        var _oRow11 = {
                            "FreightOrderDocument": "",
                            "CODocument": oData_2[i].CODocument ,
                            "Partner":"",
                            "DocumentCategory": "",
                            "COCarrier": "",
                            "UserID": "",
                            "DeliveryDocument":"",
                            "DeliveryDocumentItem": 0,
                        };
                        if (uniqueArr.indexOf(_oRow11) === -1) {
                          uniqueArr.push(_oRow11);
                        }
                    }                                          
                    var _oRow = {};
                    if(uniqueArr.length > 0)
                    {
                        for( let i = 0; i < uniqueArr.length; i++)
                        {
                            _oRow = {
                                "FreightOrderDocument": uniqueArr[i].FreightOrderDocument,
                                "CODocument":uniqueArr[i].CODocument,
                                "Partner":"",
                                "DocumentCategory": "",
                                "COCarrier": "",
                                "UserID": "",
                                "DeliveryDocument":uniqueArr[i].DeliveryDocument,
                                "DeliveryDocumentItem": 0,
                            };
                            _payload.push(_oRow);
                        }
                    } 
                return _payload;
            },
            _fnGetOutputTypeSubmit: function(){
                var _payload = [];
                var _oDataModel =  this.getModel("settings").getProperty("/outputtypes");
                var oTable = this.getView().byId("idTableOutputType");
                var aItems = oTable.getSelectedItems();
                let uniqueArr = [];    
                if(aItems.length > 0 && _oDataModel.length > 0)            
                 {
                    for(let i = 0 ; i < aItems.length; i++) {
                        for(let a = 0 ; a < _oDataModel.length; a++) {
                            var aCells = aItems[i].getCells();
                            // I know select is at 0th cell, so I can use aCells[0].
                            var rowOMessageType = aCells[0].getText();
                            var rowApplication = aCells[1].getText();
                            var rowTitle = aCells[0].getTitle();
                            if(rowApplication)
                            {
                               
                                if(rowOMessageType){
                                    if(rowOMessageType == _oDataModel[a].MessageType && rowApplication == _oDataModel[a].Application)
                                        {
                                            if (uniqueArr.indexOf(_oDataModel[a]) === -1) {
                                                uniqueArr.push(_oDataModel[a]);
                                            }
                                        }
                                }
                               
                            }
                        }
                    }           
                 } 
                 var _oRow = {};
                if(uniqueArr.length > 0)
                {
                    for( let i = 0; i < uniqueArr.length; i++)
                    {                 
                        let p = "" ;
                        let p1 = "" ;
                        if(uniqueArr[i].MessageType)
                        {
                            p = uniqueArr[i].MessageType;
                            p1 = uniqueArr[i].ActionType;
                            _oRow = {
                                "FreightOrderDocument": uniqueArr[i].FreightOrderDocument,
                                "Document":uniqueArr[i].Document,
                                "Application":uniqueArr[i].Application,
                                "MessageType":p,
                                "Language":uniqueArr[i].Language,
                                "Description":uniqueArr[i].Description,
                                "ProgramName":uniqueArr[i].ProgramName,
                                "FormName":uniqueArr[i].FormName,
                                "Partner":uniqueArr[i].Partner,
                                "PartnerFuntionc":uniqueArr[i].PartnerFuntionc,
                                "ActionType": p1
                            };
                        }   
                                            
                        _payload.push(_oRow);
                    }
                } 
                return _payload;
            },
            _fnGetEmailTextSubmit: function()
            {
                var _payload = [];
                var _oRtxt = this.getView().byId("_IDGenRichTextEditor1");
                let sHtmlValue = _oRtxt.getValue();
                var _oRow = {};
                if(sHtmlValue.length > 0)
                {
                    //let _BeginHtmlTag = " <html> <body>"
                    //let _EndHtmlTag  = " </body> </html>"
                    //sHtmlValue = _BeginHtmlTag +   sHtmlValue + _EndHtmlTag ;
                    _oRow = {
                        "TextID": "FreeText",
                        "TextValue":sHtmlValue,
                        "FreightOrderDocument": ""
                    };
                    _payload.push(_oRow);
                }
                return _payload;
            },
            _fnGetEmailAdrressSubmit: function()
            {
                var _payload = [];
                var _oRow = {};                
                var rexMail = /^\w+[\w-+\.]*\@\w+([-\.]\w+)*\.[a-zA-Z]{2,}$/;
                var oInputId_1 = "txtEmail_";
                var oInputId_2 = "";
                for(let i=0; i < 10; i++)
                {
                    let y = i + 1;
                    oInputId_2 = y;
                    var oInputId = oInputId_1.concat(oInputId_2);
                    var oInput = this.getView().byId(oInputId);
                    if(oInput)
                    {
                        if (oInput.getValue().match(rexMail)) {
                            _oRow = {
                                "UserID": "",
                                "EmailID":oInput.getValue(),
                                "FreightOrderDocument": ""
                            };
                            _payload.push(_oRow);
                        }
                    }
                }                
                return _payload;
            },
            _fnConvertTruefale : function(a){
                var b = "";
                if(a)
                {
                    if(a == true){
                        b = "X";
                    }
                }
                return b;
            },
            _fnGetUnprocessed: function(){
                let _strGreen = "";
                let _strYellow = "";
                if(this.getView().byId("_IDGenItem1Green").getSelected() == true)
                {
                    _strGreen = "1"
                }
                if(this.getView().byId("_IDGenItemYellow").getSelected() == true)
                {
                    _strYellow = "0"
                }               
                var _incl_unprocessed = _strGreen.concat("|", _strYellow);
               return _incl_unprocessed;
            },
            _fnGetSubmitData: function()
            {
                var _payload_deep_rt = {
                    DirectInvoice : "",
                    MLBInvoice:"",
                    ProformaDirectInvoice:"",
                    ProformaMLBInvoice:"",
                    ProcessStatus : "",
                    ExcelExport   : "",
                    MergeOption   : "",
                    Language: "",
                    Root2FONav: [],
                    Root2OutputNav : [],
                    Root2TextNav: [],
                    Root2CONav: [],
                    Root2EmailNav: []
               };
                //var _chk_incl_invoice = this.getView().byId("chk_incl_invoice");
                var _DirectInvoice = this._fnConvertTruefale( this.getView().byId("chk_dir_invoice").getSelected() );
                var _MLBInvoice = this._fnConvertTruefale( this.getView().byId("chk_mlb_invoice").getSelected() );
                var _ProformaDirectInvoice = this._fnConvertTruefale( this.getView().byId("chk_pro_dir_invoice").getSelected() );
                var _ProformaMLBInvoice = this._fnConvertTruefale( this.getView().byId("chk_pro_mlb_invoice").getSelected() );

                var _chk_eprt_excel = this.getView().byId("chk_eprt_excel");
                var _excel_export = this._fnConvertTruefale( _chk_eprt_excel.getSelected() );              
                var _incl_unprocessed = this._fnGetUnprocessed();
                var _merge_option = this.getModel("settings").getProperty("/selectedmergeopt");
                _payload_deep_rt.DirectInvoice  = _DirectInvoice;
                _payload_deep_rt.MLBInvoice   = _MLBInvoice;
                _payload_deep_rt.ProformaDirectInvoice  = _ProformaDirectInvoice;
                _payload_deep_rt.ProformaMLBInvoice  = _ProformaMLBInvoice ;
                _payload_deep_rt.ProcessStatus  = _incl_unprocessed;
                _payload_deep_rt.ExcelExport    = _excel_export;
                _payload_deep_rt.MergeOption    = _merge_option;            
                var _payloadbodyText = this._fnGetEmailTextSubmit();
                _payloadbodyText.forEach((_oRPayLoadText) => {
                    _payload_deep_rt.Root2TextNav.push(_oRPayLoadText);
                });
                var _payloadEmail = this._fnGetEmailAdrressSubmit();
                _payloadEmail.forEach((_oRPayLoadMail) => {
                    _payload_deep_rt.Root2EmailNav.push(_oRPayLoadMail);
                });
                var _payload_fo = this._fnGetFOSubmit();
                if(_payload_fo.length > 0)
                {
                    _payload_fo.forEach((_oRPayloadFO) => {
                        _payload_deep_rt.Root2FONav.push(_oRPayloadFO);
                    });
                }
                var _payload_output = this._fnGetOutputTypeSubmit();
                _payload_output.forEach((_oRPayloadOutput) => {
                    _payload_deep_rt.Root2OutputNav.push(_oRPayloadOutput);
                });     
              //  debugger;       
                //var _jSonObj =  JSON.stringify(_payload_deep_rt);
                //Set language
                _payload_deep_rt.Language = this.getModel("settings").getProperty("/selectedlangu");
                return _payload_deep_rt;
            },           
            onbeforeEditorInit: function(oEvent){
    /*             const oConfig = oEvent.getParameter("configuration");
                const fnSuperSetup = oConfig.setup;
                var that = this;
                oConfig.setup = (oEditor) => {
                    // if you want you can call the original setup method here
                    that.fnSuperSetup(oEditor);
                        oEditor.on("init", function () {
                            oEditor.execCommand("FontName", false, "arial, helvetica, sans-serif");
                            oEditor.execCommand("FontSize", false, "10pt");
                        });
                    }; */
            },
            onHandleChangeLangu: function(oEvent) {
                var oValidatedComboBox = oEvent.getSource(),
				sSelectedKey = oValidatedComboBox.getSelectedKey(),
				sValue = oValidatedComboBox.getValue();

                if (!sSelectedKey && sValue) {
                    oValidatedComboBox.setValueState(ValueState.Error);
                    oValidatedComboBox.setValueStateText("Please enter a valid Language!");
                } else {
                    oValidatedComboBox.setValueState(ValueState.None);
                }
            },
            onHandleLoadItemsLangu: function(oControlEvent) {
                oControlEvent.getSource().getBinding("items").resume();
            },
            onSelectionChangeLangu: function(oControlEvent)
            {
                var oValidatedComboBox = oControlEvent.getSource(),
				sSelectedKey = oValidatedComboBox.getSelectedKey();
                if(sSelectedKey.length >0)
                {
                  //  debugger;
                    var _array = this._fnFilterGetTokens();
                    if(_array.length>0)
                    {                   
                        this.fnStandardText( this._fnFilterGetTokens() );                                            
                    }
                }
            },
            onSingleConditionVHFoOkPress: function (oEvent) {
               // debugger;
                var aTokens = oEvent.getParameter("tokens");
                for(var i =0;i<aTokens.length;i++)
                {
                    aTokens[i].setKey(aTokens[i].getText());
                }               
                this._oSingleConditionMultiInputFo.setTokens(aTokens);
                this._oSingleConditionDialogFo.close();
            },
            onSingleConditionVHFoCancelPress: function (oEvent) {
                this._oSingleConditionDialogFo.close();
            },
            onSingleConditionVHFoAfterClose: function (oEvent) {
                this._oSingleConditionDialogFo.destroy();
            },
            onSingleConditionVHFORequested: function(oEvent) {
                this.onValueHelpConditionFOAuto();
            },
            onVHConsignmentTypeRequested: async function(oEvent) {
                var oMultiInputCOType = this.byId("_IDMultiInputCOType");
                this._oMultiInputCOType = oMultiInputCOType;
                if (!this._oMultiInputDialogCOType)
                 {
                       this._oMultiInputDialogCOType = await CusValueHelpDialog.createValueHelpConditionOnly({
                        title: "Consignment Type",
                        model: this.getView().getModel(),
                        multiSelect: true,
                        keyField: "ConsigmentOrderType",
                        keyDescField: "",
                        basePath: "settings>/CommonFieldsSet",
                        preFilters: [ ],
                        columns: [],
                        dataType: "String",
                        ok: function (selectedRow) {   

                            let aTokens = [];                  
                            for(var i =0; i<selectedRow.length; i++)
                            {
                                if(selectedRow[i]){
                                    selectedRow[i].setKey( selectedRow[i].getText());
                                    aTokens.push(selectedRow[i]);    
                                }                                                    
                            }
                            this._oMultiInputCOType.setTokens([]);
                            this._oMultiInputCOType.setTokens(aTokens);
                            this._oMultiInputDialogCOType.close();
                        }.bind(this),
                        beforeOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOType,true)
                        },
                        afterClose: function (oEvent) {
                            this_oMultiInputDialogCOType.close();
                        }.bind(this),
                        afterOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oMultiInputCOType,false)
                        }.bind(this)
                    });                 
                    this.getView().addDependent(this._oMultiInputDialogCOType);
                }
                this._oMultiInputDialogCOType.open();  
                this._oMultiInputDialogCOType.update();    
            },
           
            onValueHelpConditionFOAuto : async function()
            {
                var oSingleConditionMultiInputFO = this.byId("_IDGenInput1FO");
                this._oSingleConditionMultiInputFO = oSingleConditionMultiInputFO;
                if (!this._oSingleConditionDialogFO)
                 {
                       this._oSingleConditionDialogFO = await CusValueHelpDialog.createValueHelpConditionOnly({
                        title: "Freight Order",
                        model: this.getView().getModel(),
                        multiSelect: true,
                        keyField: "FreightOrderDocument",
                        keyDescField: "",
                        basePath: "settings>/CommonFieldsSet",
                        preFilters: [ ],
                        columns: [],
                        dataType: "String",
                        ok: function (selectedRow) {   

                            let aTokens = [];                  
                            for(var i =0; i<selectedRow.length; i++)
                            {
                                if(selectedRow[i]){
                                    selectedRow[i].setKey( selectedRow[i].getText());
                                    aTokens.push(selectedRow[i]);   
                                }                      
                               
                            }
                            this._oSingleConditionMultiInputFO.setTokens([]);
                            this._oSingleConditionMultiInputFO.setTokens(aTokens);
                            this._oSingleConditionDialogFO.close();
                        }.bind(this),
                        beforeOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oSingleConditionMultiInputFO,true)
                        },
                        afterClose: function (oEvent) {
                            this._oSingleConditionDialogFO.close();
                        }.bind(this),
                        afterOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oSingleConditionMultiInputFO,false)
                        }.bind(this)
                    });                 
                    this.getView().addDependent(this._oSingleConditionDialogFO);
                }
                this._oSingleConditionDialogFO.open();  
                this._oSingleConditionDialogFO.update();    
            },
            onSingleConditionVHCORequested: function(oEvent) {               
                this.onValueHelpConditionCOAuto();
            },
            onVHCreatedOnRequested: function(oEvent) {               
                this.onValueHelpConditionCreatedOnAuto();
            },
            onVHCreatedOnCORequested: function(oEvent) {              
                this.onValueHelpConditionCreatedOnCO();
            },
            onValueHelpConditionCreatedOnAuto : async function()
            {
                var o_IDMultiInputCreatedon = this.byId("_IDMultiInputCreatedon");
                this._o_IDMultiInputCreatedon = o_IDMultiInputCreatedon;
                if (!this._oIDMultiInputCreatedon)
                 {
                       this._oIDMultiInputDialogCreatedon = await CusValueHelpDialog.createValueHelpConditionOnly({
                        title: "Created On",
                        model: this.getView().getModel(),
                        multiSelect: true,
                        keyField: "Date",
                        keyDescField: "",
                        basePath: "settings>/CommonFieldsSet",
                        preFilters: [ ],
                        columns: [],
                        dataType: "Date",
                        _filterOperator : sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.BT,
                        ok: function (selectedRow) {   
                            let aTokens = [];                  
                            for(var i =0; i<selectedRow.length; i++)
                            {
                                if(selectedRow[i]){
                                    selectedRow[i].setKey( selectedRow[i].getText());
                                    aTokens.push(selectedRow[i]);   
                                }                                                       
                            }
                            this._o_IDMultiInputCreatedon.setTokens([]);
                            this._o_IDMultiInputCreatedon.setTokens(aTokens);
                            this._oIDMultiInputDialogCreatedon.close();
                        }.bind(this),
                        beforeOpen: function(oEvent){                         
                            this.fnSetBusyIndicatorOnDetailControls(this._o_IDMultiInputCreatedon,true)
                        },
                        afterClose: function (oEvent) {
                            this._oIDMultiInputDialogCreatedon.close();
                        }.bind(this),
                        afterOpen: function(oEvent){
                           
                            this.fnSetBusyIndicatorOnDetailControls(this._o_IDMultiInputCreatedon,false)
                        }.bind(this)
                    });                 
                    this.getView().addDependent(this._oIDMultiInputDialogCreatedon);
                }
                this._oIDMultiInputDialogCreatedon.open();        
                let aTokens = []; 
                this._oIDMultiInputDialogCreatedon.setTokens(aTokens);
                //var o_IDMultiInputCreatedon = this.byId("_IDMultiInputCreatedon");
               // this._o_IDMultiInputCreatedon = o_IDMultiInputCreatedon;
                let abTokens = Formatter.fnInitDateToken();
               // this._o_IDMultiInputCreatedon.setTokens(abTokens);
                this._oIDMultiInputDialogCreatedon.setTokens(abTokens);
                this._oIDMultiInputDialogCreatedon.update();   
            },
            onValueHelpConditionCreatedOnCO : async function()
            {
                var o_IDMultiInputCreatedonCO = this.byId("_IDMulInputCreatedonCO");
                this._o_IDMultiInputCreatedonCO = o_IDMultiInputCreatedonCO;
                if (!this._oIDMultiInputDialogCreatedonCO)
                 {
                       this._oIDMultiInputDialogCreatedonCO = await CusValueHelpDialog.createValueHelpConditionOnly({
                        title: "Created On",
                        model: this.getView().getModel(),
                        multiSelect: true,
                        keyField: "Date",
                        keyDescField: "",
                        basePath: "settings>/CommonFieldsSet",
                        preFilters: [ ],
                        columns: [],
                        dataType: "Date",
                       _filterOperator : sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation.BT,
                        ok: function (selectedRow) {   

                            let aTokens = [];                  
                            for(var i =0; i<selectedRow.length; i++)
                            {
                                if(selectedRow[i]){
                                    selectedRow[i].setKey( selectedRow[i].getText());
                                    aTokens.push(selectedRow[i]);   
                                }                                                       
                            }
                            this._o_IDMultiInputCreatedonCO.setTokens([]);
                            this._o_IDMultiInputCreatedonCO.setTokens(aTokens);
                            this._oIDMultiInputDialogCreatedonCO.close();
                        }.bind(this),
                        beforeOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(this._o_IDMultiInputCreatedonCO,true)
                        },
                        afterClose: function (oEvent) {
                            this._oIDMultiInputDialogCreatedonCO.close();
                        }.bind(this),
                        afterOpen: function(oEvent){
                          
                            this.fnSetBusyIndicatorOnDetailControls(this._o_IDMultiInputCreatedonCO,false)
                        }.bind(this)
                    });                 
                    this.getView().addDependent(this._oIDMultiInputDialogCreatedonCO);
                }
                this._oIDMultiInputDialogCreatedonCO.open();                 
                let aTokens = []; 
                this._oIDMultiInputDialogCreatedonCO.setTokens(aTokens);
               // var o_IDMultiInputCreatedon = this.byId("_IDMulInputCreatedonCO");
                //this._o_IDMultiInputCreatedonCO = o_IDMultiInputCreatedon;
                let abTokens = Formatter.fnInitDateToken();
                //this._o_IDMultiInputCreatedonCO.setTokens(abTokens);
                this._oIDMultiInputDialogCreatedonCO.setTokens(abTokens);   
                this._oIDMultiInputDialogCreatedonCO.update(); 
            },
            onValueHelpConditionCOAuto : async function()
            {
                var oSingleConditionMultiInputCO = this.byId("_IDMultiInputCO");
                this._oSingleConditionMultiInputCO = oSingleConditionMultiInputCO;
                if (!this._oSingleConditionDialogCO)
                 {
                       this._oSingleConditionDialogCO = await CusValueHelpDialog.createValueHelpConditionOnly({
                        title: "Consignment Order",
                        model: this.getView().getModel(),
                        multiSelect: true,
                        keyField: "CODocument",
                        keyDescField: "",
                        basePath: "settings>/CommonFieldsSet",
                        preFilters: [ ],
                        columns: [],
                        dataType: "String",
                        ok: function (selectedRow) {   
                            let aTokens = [];                  
                            for(var i =0; i<selectedRow.length; i++)
                            {
                                if(selectedRow[i]){
                                    selectedRow[i].setKey( selectedRow[i].getText());
                                    aTokens.push(selectedRow[i]);   
                                }                        
                               
                            }
                            this._oSingleConditionMultiInputCO.setTokens([]);
                            this._oSingleConditionMultiInputCO.setTokens(aTokens);
                            this._oSingleConditionDialogCO.close();
                        }.bind(this),
                        beforeOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oSingleConditionMultiInputCO,true)
                        },
                        afterClose: function (oEvent) {
                            this._oSingleConditionDialogCO.close();
                        }.bind(this),
                        afterOpen: function(oEvent){
                            this.fnSetBusyIndicatorOnDetailControls(oSingleConditionMultiInputCO,false)
                        }.bind(this)
                    });                 
                    this.getView().addDependent(this._oSingleConditionDialogCO);
                }
                this._oSingleConditionDialogCO.open();  
                this._oSingleConditionDialogCO.update();    
            },
            onValueHelpRequestAuto : function (oEvent) {
                let aFilter = [];
                var oID = oEvent.getParameters().id;
                let oControlname = oID.split("--")[2];
                this.oControl= this.byId(oControlname);   
                let _entityName = oEvent.oSource.mProperties.name;
                this._oSourceFieldIDF4 = oEvent.getSource();    
                aFilter.push(
                    //Entity type
                    new sap.ui.model.Filter("EntityType", sap.ui.model.FilterOperator.EQ, _entityName)
                );
                this.fnSetBusyIndicatorOnDetailControls(this.oControl,true)
                this.getService().getCommonFieldsSet(aFilter).then(
                    function (oData) {        
                        this.fnSetBusyIndicatorOnDetailControls(this.oControl,false)
                        let arrFieldsSet = [];
                        let arrayFieldsLabel = [];
                        let arrayColumns = [];
                        let _inlineCount = oData.__count;
                        for( let i = 0; i<oData.results.length; i++)
                        {
                            if(i == 0)
                            {                            
                                arrayFieldsLabel.push(oData.results[i]);
                            }
                            else if( i == 1)
                            {
                                arrayColumns.push(oData.results[i]);
                            }
                            else if( i > 1)
                            {
                                arrFieldsSet.push(oData.results[i]);
                            }
                        }      
                        if(oData.results.length>0)
                        {
                            switch(oControlname) {
                                case "_IDMultiInputCarrier":
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Carrier",_entityName,_inlineCount);
                                  break;
                                case "_IDMultiInputShiptoParty":
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Ship to Party",_entityName,_inlineCount);
                                  break;
                                 case "_IDMultiInputCreatedBy":
                                    // code block onValueHelpPopupAutoCreatedBy
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Created By",_entityName,_inlineCount);
                                    break;  
                                case "_IDMultiInputLifeCycle":                            
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Life Cycle",_entityName,_inlineCount);
                                    break;  
                                case "_IDMultiInputPlantandExcGroup":                              
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Plant And Execute Group",_entityName,_inlineCount);
                                     break;  
                                case "_IDMultiInputOrgUnit" :  
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Plan. and Exec. Org",_entityName,_inlineCount);
                                    break;       
                                case "_IDMultiInputFreightOrderType":                               
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Freight Order Type",_entityName,_inlineCount);
                                    break;  
                                case "_IDMultiInputTransportPlanningStatus":                            
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Transport Planning Status",_entityName,_inlineCount);
                                    break;   
                                case "_IDMulInputCarrierCO" :  
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Carrier",_entityName,_inlineCount);
                                    break;     
                                case "_IDMulInputShiptoPartyCO":
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Ship to Party",_entityName,_inlineCount);
                                    break;
                                case "_IDMulInputCreatedByCO":
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Created By",_entityName,_inlineCount);
                                    break;
                                case "_IDMulInputLifeCycleCO":                              
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Life Cycle status",_entityName,_inlineCount);
                                    break;  
                                case "_IDMulInpPlantandExcGrCO":                            
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Plan. Exec. Group",_entityName,_inlineCount);
                                        break;  
                                // case "_IDMultiInputCOType":
                             
                                //     this.onValueHelpPopupCOType(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Consignment Type",_entityName);
                                //     break;  
                                case "_IDMultiInputPlanningStatusCO":                             
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Transport Planning Status",_entityName,_inlineCount);
                                    break;   
                                case "_IDMultiInputOrgUnitCO" :  
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Plan. and Exec. Org",_entityName,_inlineCount);
                                    break;       
                                case "_IDMultiInputPartnerRefNumber":                             
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"WareHouse Number",_entityName,_inlineCount);
                                    break;  
                                case "_IDMultiInputWareHouseNumber":                           
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"WareHouse Number",_entityName,_inlineCount);
                                    break;  
                                case "_IDMultiInputWareHouseDoor":
                               
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"WareHouse Door",_entityName,_inlineCount);
                                    break;   
                                case "_IDMultiInputWHExcStatus" :  
                                    this.onValueHelpPopupAuto(arrayFieldsLabel,arrayColumns,arrFieldsSet,this.oControl,"Whse Proc. Status",_entityName,_inlineCount);
                                    break;              
                                default:
                                  // code block
                              }   
                        }                                           
                    }.bind(this),
                    function (oError) {    
                        this.fnSetBusyIndicatorOnDetailControls(this.oControl,false)                     
                    }.bind(this)
                ); 
            },          
            onValueHelpPopupAuto : async function (_oLabels,_oColumns,_oData1,oControl,_title,_entityName,_inlineCount) {      
               // debugger;
                this.fnSetBusyIndicatorOnDetailControls(oControl,true)
                var _ColumnFields = CusValueHelpDialog.fnCreateBindingColumn(_oLabels,_oColumns);
                let arrFieldsSet = CusValueHelpDialog.fnReGenerateOdataSet(_oLabels,_oColumns,_oData1,"/CommonFieldsSet"); 
                this.getModel("settings").setProperty("/CommonFieldsSet", []);
                this.getModel("settings").setProperty("/CommonFieldsSet", arrFieldsSet);
                let arrCols = _oColumns[0];
                let dataService = this.getService();
                this._valueHelpDialog = await CusValueHelpDialog.createValueHelp({
                    title: _title,
                    model: this.getModel("settings"),
                    multiSelect: true,
                    keyField: arrCols["Field1"],
                    keyDescField: "",
                    basePath: "settings>/CommonFieldsSet",
                    preFilters: [ ],
                    columns: _ColumnFields,
                    modeQuery: 2,
                    oService: this.getService(),
                    entityName: _entityName,
                    labelDefinition: _oLabels,
                    columnDefiniton: _oColumns,
                    inlineCount: _inlineCount,
                    ok: function (selectedRow) {   
                        let aTokens = [];                  
                        for(var i =0; i<selectedRow.length; i++)
                        {
                            if(selectedRow[i])
                            {
                                var oToken1 = new Token({
                                    key: selectedRow[i][arrCols["Field1"]],
                                    text: selectedRow[i][arrCols["Field1"]]
                                });  
                                aTokens.push(oToken1);   
                            }                                                   
                        }
                        this._oSourceFieldIDF4.setTokens(aTokens);
                        this._valueHelpDialog.close();
                    }.bind(this),
                    beforeOpen: function(oEvent){
                        this.fnSetBusyIndicatorOnDetailControls(oControl,true)
                    }.bind(this),
                    afterOpen: function(oEvent){
                        this.fnSetBusyIndicatorOnDetailControls(oControl,false)
                    }.bind(this),
                    afterClose : function(oEvent){
                        this._valueHelpDialog.destroy();
                    }.bind(this),
                    cancel: function (oEvent) {
                        // Handle the case when the user cancels the dialog
                        // You can add any specific logic or reset values here
                        this._valueHelpDialog.setBusy(false);
                        this._valueHelpDialog.close();
                    }.bind(this)
                });                 
                this.getView().addDependent(this._valueHelpDialog);

                this.fnSetBusyIndicatorOnDetailControls(oControl,false)
                let aTokens = []; 
                this._valueHelpDialog.setTokens(aTokens);
                this._valueHelpDialog.setTokens(this.oControl.getTokens());
                this._valueHelpDialog.update();
                this._valueHelpDialog.open();
            },           
            onExit: function() {
                const oModel = this.getModel("settings");
                this.getView().setModel();
                oModel.destroy();
            },
            onHandleChangeMergeOption: function(oEvent) {
                var oValidatedComboBox = oEvent.getSource(),
				sSelectedKey = oValidatedComboBox.getSelectedKey(),
				sValue = oValidatedComboBox.getValue();
                if (!sSelectedKey && sValue) {
                    oValidatedComboBox.setValueState(ValueState.Error);
                    oValidatedComboBox.setValueStateText("Please choose a valid value!");
                } else {
                    oValidatedComboBox.setValueState(ValueState.None);
                }
            },                 
        });
    });
