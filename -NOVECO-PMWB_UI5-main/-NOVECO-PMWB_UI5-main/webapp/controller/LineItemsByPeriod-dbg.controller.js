sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"sap/ui/core/Fragment",
	"../utils/persoUtils",
	"../utils/constParam"

], function (Controller, Util, Fragment, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.LineItemsByPeriod", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().subscribe("menu", "exportExcel", this.exportTable,this);

			var oView = this.getView();
			var oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(function () {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});

			this._oModel = new sap.ui.model.json.JSONModel();
			oView.setModel(this._oModel);

			this.byId("idTableLineItemsPer").bindRows({
				path: "/rows",
				parameters: {
					arrayNames: ["nodes"]
				}
			});

			this.byId("idTableLineItemsPer").expandToLevel(2);

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().unsubscribe("menu", "exportExcel", this.exportTable,this);
		},

		onReset: function () {
			var skipList = ["columns"];
			Util.resetModel(this._oModel, skipList);
		},

		layoutInit: function () {
			var oData = Util.getTableColumns("FPER");
			if (oData.length === 0) { return; }
			// this._oModel.oData['profiles'] = Util.getTableVariants('FPER');
			this._oModel.setProperty("/profiles", Util.getTableVariants("FPER"));

			// this.refreshColumns(oData, 'idTableLineItemsPer', "NOVECO.UI5_PMWB_SRV.LineItemsByPer", "columns");
			this.setTableColumns(oData, "idTableLineItemsPer", "NOVECO.UI5_PMWB_SRV.LineItemsByPer", "columns", this.byId("idTableLineItemsPer"));
			Util.setFreezColumn(this.byId("idTableLineItemsPer"), oData);
			Util.defaultProfile("idVarianTreeTable", oData[0].Variant, this);
			// this._oModel.refresh(false);
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			var param = {
				oData: oData,
				oModel: this._oModel,
				tableId: sTableId,
				metaTable: sMetaTable,
				columnDataPath: sColumnDataPath,
				oTable: oTable,
				bSave: bSaveLayout
			};

			Util.setTableColumns(param, this.columnFactory.bind(this), this);

		},

		onOpenPopover: function (oEvent) {
			persoUtils.onOpenPopover(oEvent, this);
		},

		onSelectProfile: function (profile) {

			var sTabVariant = profile;

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: "FPER",
					variant: sTabVariant
				},
				success: function (oData, response) {
					// this.byId('idTableLineItemsPer').destroyColumns();

					var oColumns = Util.sortColumns(oData.results);
					// this.refreshColumns(oColumns, 'idTableLineItemsPer', "NOVECO.UI5_PMWB_SRV.LineItemsByPer", "columns");
					this.setTableColumns(oColumns, "idTableLineItemsPer", "NOVECO.UI5_PMWB_SRV.LineItemsByPer", "columns", this.byId(
						"idTableLineItemsPer"));
					Util.setFreezColumn(this.byId("idTableLineItemsPer"), oColumns);

				}.bind(this),
				error: function (oError) { }
			});
		},

		onTreeRowSelected: function (c, e, d) {

			// Need to fix multiple requests
			if (!d || !Util.navigationCheck("TAB_LINE_ITMS_BY_PER")) {
				return;
			}
			this.fillTable();
		},

		onIconTabBarSelect: function (c, e, d) {

			//		Util.setBusyTabPanel(false);

			if (!d || !Util.navigationCheck("TAB_LINE_ITMS_BY_PER")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_LINE_ITMS_BY_PER", this.getOwnerComponent().getModel("mainModel"));
			this.fillTable();
		},

		fillTable: function () {
			var oModel = this.getOwnerComponent().getModel("mainModel");

			oModel.read("/LineItemsByPerSet", {
				success: function (oData) {
					if (oData.results.length === 0) { return; }

					oData.results.sort(function compare(a, b) {
						if (a.Buper < b.Buper) {
							return -1;
						}
						if (a.Buper > b.Buper) {
							return 1;
						}
						return 0;
					});
					this._oModel.setProperty("/oData", oData.results.slice());

					var tabGroupBy = ["PeriodName", "Gjahr"];
					this._oModel.setProperty("/rows", Util.doGroup1(tabGroupBy, this._oModel.oData.oData, this._oModel.oData.columns));
					Util.setBusyTabPanel(false);

				}.bind(this),
			});
		},

		onPersoButtonPressed: function (oEvent) {
			var idTable = "idTableLineItemsPer";
			this["_oTPC" + idTable].openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function () {

			var id = "idTableLineItemsPer";
			var perso = this["_oTPC" + id];
			var param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param,
				this);

		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			var sName = oContext.name;
			var sType = oContext.type;
			var sLabel = oContext["sap:label"];
			var bVisible = oContext["sap:visible"] !== "false" && !sHide;
			var iLen = oContext.maxLength;
			var sColumnWidth = "5rem";

			iLen = iLen ? parseInt(iLen, 10) : 10;

			switch (sType) {
				case "Edm.String":
					if (sName === "Description") { sColumnWidth = "20rem"; }
					else if (iLen >= 15) {
						sColumnWidth = "11rem";
					} else if (iLen >= 7) {
						sColumnWidth = "9rem";
					} else if (iLen >= 6) {
						sColumnWidth = "5rem";
					} else {
						sColumnWidth = "3rem";
					}
					break;
				case "Edm.Boolean":
					sColumnWidth = "3em";
					break;
				default:
					sColumnWidth = "7em";
					break;
			}

			var customData = new sap.ui.core.CustomData({
				key: "keynoveco",
				writeToDom: true,
				value: "test"
			});

			var textFld = new sap.m.Text({

				text: {
					parts: [{
						path: sName,
						type: sType.indexOf("Decimal") >= 0 ? Util.floatType(2) : new sap.ui.model.type.String
					}, {
						path: "Gjahr"
					}, {
						path: "PeriodName"
					}],

					formatter: function (v, a, b) {
						// if (sName === 'PeriodName' && v === undefined && a === null && b === null) {
						// }
						return v;
					},
				},

				wrapping: false
			});

			var triggerHyperLink = function (oEvent, colName) {
				// var rowId = oEvent.getSource().getParent().getIndex();
				var cellValue = oEvent.getSource().getText();
				var UrlString;
				var sControl = "lineitemsper";
				var oTableContext = oEvent.getSource().getParent().getBindingContext().getObject(); //this.byId("idTableLineItemsPer").getContextByIndex(rowId);

				switch (colName) {
					case "ActName":
					case "Posid":
						Util.navigateTreeByPosid(cellValue);
						break;
					default:

						var uniqKey = [oTableContext.Objnr, oTableContext.Kstar, colName, sControl, oTableContext.Buper].toString();

						// return;
						oEvent.getSource().getModel("mainModel").callFunction(
							"/backendfunction", {
							method: "GET",
							urlParameters: {
								Action: "DRILDOWN",
								Name: "DRILDOWN",
								Value: uniqKey
							},
							success: function (oData, response) {
								if (oData.results[0].Value) {
									UrlString = Util.getHostUrl() + uniqKey + ";L_CTRL-LOW=" + sControl;
									sap.m.URLHelper.redirect(UrlString, true);
								}
							}.bind(this),
							error: function (oError) { }
						});

						break;
				}
			}.bind(this);

			var lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: sName === "Posid" || sName === "ActName" ? new sap.ui.model.type.String : Util.floatType(2)
				},
				enabled: {
					path: "Posid",
					formatter: function (v) {
						return !v && sName !== "Posid" ? false : true;
					}
				},
				//		emphasized: sName === 'Posid' ? true : false,
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass("hyperLinkColor");

			var isHyperlink = function (fldName) {
				if ((sName === "CostActualMe" || sName === "CostActualTd" || sName === "CostActual" || sName === "CommitmentsMe" || sName ===
					"CommitmentsTd" || sName === "Commitments")) {
					return true;
				} else {
					return false;
				}
			};

			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
				grouped: false,
				sorted: false,
				sortProperty: false,
				filterProperty: false,
				showFilterMenuEntry: false,
				showSortMenuEntry: false,
				width: sColumnWidth,
				autoResizable: true,
				label: new sap.m.Label({
					text: sLabel
				}),

				template: isHyperlink(sName) || (sName === "Posid") || (sName === "ActName") ? lnkDrilDown : textFld,

				hAlign: sType && sType.indexOf("Decimal") >= 0 ? "End" : "Begin"
			});
		},

	});

});