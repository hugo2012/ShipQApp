sap.ui.define([
    "sap/ui/core/mvc/Controller",
    'sap/m/MessageToast'
], (Controller,MessageToast) => {
    "use strict";

    return Controller.extend("com.bosh.svg.demo.controller.Main", {
        onInit() {
            this.getView().setModel(new sap.ui.model.json.JSONModel({
                editMode: false
            }), "ui");
        },
        onAddBoxPress: function() {
            var bEdit = this.getView().getModel("ui").getProperty("/editMode");
            this.getView().getModel("ui").setProperty("/editMode", !bEdit);
            sap.m.MessageToast.show(bEdit ? "Edit Mode Off" : "Click on the image to add a box");
        },
        onSvgClick: function(oEvent) {
            var bEdit = this.getView().getModel("ui").getProperty("/editMode");
            if (!bEdit) return;

            // 1. Get the SVG coordinate space
            var oImageMap = this.byId("myImageMap");
            var oSvg = oImageMap.getDomRef().querySelector("svg");
            var point = oSvg.createSVGPoint();
            
            // 2. Transform click to SVG coordinates
            point.x = oEvent.clientX;
            point.y = oEvent.clientY;
            var cursorPoint = point.matrixTransform(oSvg.getScreenCTM().inverse());

            // 3. Add new hotspot to the model
            var oModel = this.getView().getModel();
            var aHotspots = oModel.getProperty("/Hotspots");
            
            aHotspots.push({
                x: Math.round(cursorPoint.x - 50), // Center the box on click
                y: Math.round(cursorPoint.y - 50),
                w: 100,
                h: 100,
                title: "New Area",
                status: "New",
                details: "Double click to edit text"
            });

            oModel.setProperty("/Hotspots", aHotspots);
            oModel.refresh(true); // Forces the Custom Control to re-render the new rect
        },
        onHotspotPress: function(oEvent) {
            var sTarget = oEvent.getParameter("target");
            MessageToast.show("Navigating to: " + sTarget);
            // Here you would use this.getOwnerComponent().getRouter().navTo(sTarget);
        },
        onSaveLayout: function() {
            debugger;
            var aData = this.getView().getModel().getProperty("/Hotspots");
            // Use ODataModel.update() or a simple jQuery.ajax POST to send aData back to SAP
            MessageToast.show("Coordinates saved to SAP Backend!");
            //Save to SAP
            //this.onSaveBatch();
        },

        // Alternative: Batch Processing
        onSaveBatch: function() {
            var oODataModel = this.getView().getModel();
            var aHotspots = this.getView().getModel("local").getProperty("/Hotspots");

            oODataModel.setUseBatch(true);

            aHotspots.forEach(function(oSpot) {
                var sPath = oODataModel.createKey("/HotspotSet", { ID: oSpot.id });
                oODataModel.update(sPath, {
                    X: oSpot.x, Y: oSpot.y, Width: oSpot.w, Height: oSpot.h
                });
            });

            oODataModel.submitChanges({
                success: function() { sap.m.MessageToast.show("Batch Save Successful"); },
                error: function() { sap.m.MessageBox.error("Batch Save Failed"); }
            });
        },
        onAddNewBox: function(oEvent) {
            var oModel = this.getView().getModel();
            var aHotspots = oModel.getProperty("/Hotspots");
            
            aHotspots.push({
                x: oEvent.getParameter("x"),
                y: oEvent.getParameter("y"),
                w: 100, h: 100,
                title: "New Section",
                details: "Change me in the model"
            });
            
            oModel.setProperty("/Hotspots", aHotspots);
            sap.m.MessageToast.show("Box added!");
        },

        onDeleteBox: function(oEvent) {
            var iIndex = oEvent.getParameter("index");
            var oModel = this.getView().getModel();
            var aHotspots = oModel.getProperty("/Hotspots");
            
            aHotspots.splice(iIndex, 1); // Remove the item
            
            oModel.setProperty("/Hotspots", aHotspots);
            sap.m.MessageToast.show("Box removed");
        }
    });
});