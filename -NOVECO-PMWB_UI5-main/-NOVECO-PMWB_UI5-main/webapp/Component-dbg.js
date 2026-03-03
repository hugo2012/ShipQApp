/*eslint-disable no-console, no-alert */

sap.ui.define([
	"sap/ui/core/UIComponent",
	"com/noveco/pmwb/model/models",
	"sap/ui/core/routing/HashChanger",
], function (UIComponent, models, HashChanger) {
	"use strict";

	return UIComponent.extend("com.noveco.pmwb.Component", {

		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */

		destroy: function () {
			UIComponent.prototype.destroy.apply(this, arguments);
		},

		init: function () {
			const gantAppTesting = false;

			jQuery.sap.registerModulePath("selectScreen", "./ProjectSelectScreen");
			// change hash for gantt only application
			let resetHash;
			try {
				const app = sap.ushell.Container.getService("URLParsing").getHash(location.href).split("-")[1].split("&")[0];
				if (app.includes("gantt_app") || gantAppTesting) { resetHash = "ganttApp"; }
				else { resetHash = ""; }
			} catch (err) {
				resetHash = "";
			}
			// set message model
			this.setModel(sap.ui.getCore().getMessageManager().getMessageModel(), "message");

			// set the device model
			this.setModel(models.createDeviceModel(), "device");

			this.setModel(new sap.ui.model.json.JSONModel({
				edit: false
			}), "wbModel");

			this.setModel(new sap.ui.model.json.JSONModel(), "ganttModel");
			this.setModel(new sap.ui.model.json.JSONModel(), "f4Model");

			this.setModel(new sap.ui.model.json.JSONModel({
				noveco_sap_logo: $.sap.getModulePath("com.noveco.pmwb", "/images/noveco_sap_logo.png"),
				noveco_sap_logo_right: $.sap.getModulePath("com.noveco.pmwb", "/images/noveco_sap_logo_right.png")
			}), "images");

			this.setModel(new sap.ui.model.json.JSONModel({
				ui: {
					ui5_new: parseInt(sap.ui.getCore().getConfiguration().getVersion().getMinor(), 10) > 60,
					position: "Vertical",
					ganttType: "project",
					ganttResType: "resouce",
					visible: true,
					projectTitle: "",
					projectAvatar: "---",
					relation: false,
					persoId: "idTreeTable",
					btnResource: false,
					btnReschedule: false,
					btnResGanttReload: false,
					sideMenuItem: !resetHash.length ? "workbench" : "gantt",
					sidebarVisible: false,
				},
				ctrl: {
					edit: false,
					defaultApp: !resetHash.length,
					devTest: false,
				},
				resGantt: {
					treeView: false,
					allocDisable: true,
					allocExists: false,
					filterBtnVisible: true
				},
			}), "headerModel");

			HashChanger.getInstance().replaceHash(resetHash);

			this.setModel(new sap.ui.model.json.JSONModel({
				textPool: {},
				textLabels: {}
			}), "textModel");

			console.log("Models Initialized");

			UIComponent.prototype.init.apply(this, arguments);
			this.getRouter().initialize();

		}
	});
});