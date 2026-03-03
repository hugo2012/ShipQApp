sap.ui.define([], function () {
    "use strict";
    // var vFlag = false;
    return { // *** Text for Standard / Local ltrans
        dateText: function (oDate) {
			 var sDate = "";
            if (oDate) { // var sReturn;
                //debugger;
                oDate = new Date(oDate)
               
                /* var year = oDate.getFullYear();																																													var date1 = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).getDate(); */
                var oDateFormat = sap.ui.core.format.DateFormat.getDateInstance(
					{ style: "medium" } 
				);
                // return sReturn;
                sDate = oDateFormat.format(new Date(oDate));
				// return oDateFormat.format(new Date(oDate));
                /* var dateCompare = new Date(year, month, date) > new Date(year1, month1, date1);																																																																																				} */
            }
            return sDate;
        }
       /*  boolean: function () {
            return vFlag;
        } */
    };
});
