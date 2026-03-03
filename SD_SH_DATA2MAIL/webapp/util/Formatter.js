sap.ui.define([
    'sap/m/Token'
], function (Token) {
	"use strict";
    return {
            fnFormatDateOdata :function(sDate)
            {             
                if(sDate)
                {
                    let oDateFormat = sap.ui.core.format.DateFormat.getDateInstance({
                        style: "medium",
                        pattern: "yyyy-MM-ddTHH:mm:ss"
                    });
                    let a1 = oDateFormat.format(sDate);
                    return a1; 
                }
                else{ return ""; }
                
            }  ,
            fnFormatDateUI5Display :function(oDate)
            {             
                if(isNaN(new Date(oDate)))
                {
                    return "";
                }
                var dd = oDate.getDate();
                var mm = oDate.getMonth() + 1;
                var yyyy = oDate.getFullYear();
                if (dd < 10) {
                    dd = "0" + dd;
                }
                if (mm < 10) {
                    mm = "0" + mm;
                }
                var sFormattedDate = dd + "." + mm + "." + yyyy ;
                return sFormattedDate;
                
            }  ,
            formatOdataDateTimeZone: function (oDate) {
                if (oDate === null || oDate === undefined) {
                    return "";
                }
                if(isNaN(new Date(oDate)))
                {
                    return "";
                }
                var dd = oDate.getDate();
                var mm = oDate.getMonth() + 1;
                var yyyy = oDate.getFullYear();
                if (dd < 10) {
                    dd = "0" + dd;
                }
                if (mm < 10) {
                    mm = "0" + mm;
                }
                var sFormattedDate = yyyy + "-" + mm + "-" + dd + "T00:00:00.0000000Z";
                return sFormattedDate;
            },
            fnFormatStringDateTime: function (sDateTime) {
                if(sDateTime)
                {
                    var pattern = /(\d{2})\.(\d{2})\.(\d{4})/;
                    var oDate = new Date(sDateTime.replace(pattern,'$3-$2-$1'))
                    return oDate;
                }    
            } ,
            fnRemoveArrDuplicates: function(array) {
                let uniqueArr = [];             
                for(let i = 0 ; i < array.length; i++) {
                  if (uniqueArr.indexOf(array[i]) === -1) {
                    if(array[i])
                    {
                        uniqueArr.push(array[i]);
                    }
                  }
                }
                return uniqueArr;
              } ,
              isDateValid: function (dateStr) {
                let dateReg = /^\d{2}([.])\d{2}\1\d{4}$/;
                if(!isNaN(new Date(dateStr))) 
                {
                    if(dateStr.match(dateReg))
                    {
                        return true;
                    }
                    else{
                        return false;
                    }
                }
                else
                {
                    if(dateStr.match(dateReg))
                    {
                        return true;
                    }
                    else{
                        return false;
                    }
                    //return false;
                }
              },
              onValidateEmail: function(oEvent)           
              {
                  var oInput = oEvent.getSource();
                  // The following Regex is only used for demonstration purposes and does not cover all variations of email addresses.
                  // It's always better to validate an address by simply sending an e-mail to it.
                  var rexMail = /^\w+[\w-+\.]*\@\w+([-\.]\w+)*\.[a-zA-Z]{2,}$/;
                  if (!oInput.getValue().match(rexMail)) {
                      //throw new ValidateException("'" + oValue + "' is not a valid e-mail address");
                     // MessageToast.show( oInput.getValue() + " is not a valid email address");       
                      oInput.setValueState(sap.ui.core.ValueState.Error);
                      oInput.setValueStateText("Invalid e-mail address");
                  }
                  else{ oInput.setValueState(sap.ui.core.ValueState.SUCCESS);}
              }  ,
              fnInitDateToken: function()
              {
                let fromdate = new Date();  
                let day = fromdate.getDate() - 10;
                fromdate.setDate(day);
                let todate = new Date(); 
                let strFromDate = this.fnFormatDateUI5Display(fromdate);
                let strToDate = this.fnFormatDateUI5Display(todate);
                let strRangeDate = strFromDate + "..." + strToDate;
                var a1 = new Token({key: strRangeDate, text: strRangeDate}).data("range", {
                    "include": true,
                    "operation": sap.ui.model.FilterOperator.BT,
                    "keyField": "Date",
                    "value1": fromdate,
                    "value2": todate
                });
                let oTokens_1 = [];
                oTokens_1.push(a1);
                let b = oTokens_1;
                return b;
              }             
   }; 
});