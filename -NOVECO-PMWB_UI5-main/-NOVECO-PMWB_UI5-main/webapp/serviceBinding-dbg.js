function initModel() {
	const sUrl = "/sap/opu/odata/noveco/UI5_PMWB_SRV/";
	const oModel = new sap.ui.model.odata.ODataModel(sUrl, true);
	sap.ui.getCore().setModel(oModel);
}