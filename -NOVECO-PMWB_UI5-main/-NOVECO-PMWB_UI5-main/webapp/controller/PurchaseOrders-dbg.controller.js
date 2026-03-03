sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/Charts",

], function (Controller, Util, dynTable, Charts) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.PurchaseOrders", {

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("Forecast", "PurchaseOrderSelect", this.OrderSelect, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.ProjectOpen, this);
			sap.ui.getCore().getEventBus().subscribe("action", "noTabReload", this.setNoReloadAfterSave, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this.getView().setModel(this._oModel);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");

			Charts.draw21(this._oModel, "100_stacked_bar", this.getView().byId("id10"));

			this.byId("idDeliverySh").attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("Forecast", "PurchaseOrderSelect", this.OrderSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.ProjectOpen, this);
			sap.ui.getCore().getEventBus().subscribe("action", "noTabReload", this.setNoReloadAfterSave, this);
		},

		editToggle: function (c, e, d) {
			if (Util.navigationCheck("TAB_PO_DETAILS")) {
				this.setChangeMode(d.edit);

				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/actionPO", {
					method: "GET",
					urlParameters: {
						Action: "TOGGLE_CHANGE",
						Value: ""
					},
					success: function (oData) {
						this.getData();
					}.bind(this)
				});
			}
		},

		onReset: function () {
			const skipList = ["col_ch", "col_ch", "col_ver"];
			Util.resetModel(this._oModel, skipList);
			Util.blockPanel(false);
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_PO_DETAILS")) {
				return;
			}
			this.getHeader();
		},

		OrderSelect: function (c, e, d) {
			this._selOrder = d;
		},

		ProjectOpen: function () {
			Util.setGlobalVar("PO_DETAILS-ACTIVETAB", this.byId("idIconTabBar").getSelectedKey(), this.getOwnerComponent().getModel("mainModel"));
		},

		setNoReloadAfterSave: function () {
			this._selOrder = true;
		},

		onTabSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_PO_DETAILS")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_PO_DETAILS", this.getOwnerComponent().getModel("mainModel"));
			Util.setGlobalVar("PO_DETAILS-ACTIVETAB", this.byId("idIconTabBar").getSelectedKey(), this.getOwnerComponent().getModel("mainModel"));

			this.setChangeMode(Util.editMode());
			this._uiModel.setProperty("/edit", Util.editMode());
			this.getHeader(!this._selOrder);
		},

		onDDSelectionChange: function (oEvent) {

			const changeVariable = oEvent.getSource().data("FieldName");
			const selectedKey = oEvent.getSource().getSelectedKey();

			Util.setGlobalVar(changeVariable, selectedKey, this.getOwnerComponent().getModel(
				"mainModel"), function () {
					this.getHeader(false);
				}.bind(this));

		},

		onToolBarBtnPressed: function (event) {
			switch (event.getSource().data("Action")) {
				case "ADD_YEAR":
					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/actionPO", {
						method: "GET",
						urlParameters: {
							Action: "ADD_YEAR",
							Value: ""
						},
						success: function (oData) {
							this.getData();
						}.bind(this)
					});
					break;
				case "DETAILS":

					const selPO = this._oModel.getProperty("/ui/PurchaOrderSelKey");

					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/getCommitments", {
						urlParameters: {
							Ebeln: selPO.slice(0, 13).trim(),
							Ebelp: selPO.slice(13, 16).trim()
						},
						success: function (oData) {
							const commitments = oData.getCommitments;
							if (commitments) {
								const UrlParam = [commitments.refbt, commitments.refbn, commitments.gjahr, commitments.rfpos, "forecast"].toString();
								const UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + "po";
								window.open(UrlString, "_blank");
							}
						}
					});
					break;
				case "SES":

					const UrlParam = this._oModel.getProperty("/ui/PurchaOrderSelKey").slice(0, 13).trim();
					const sControl = "SES";

					const UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
					sap.m.URLHelper.redirect(UrlString, true);

					break;
				default:
			}
		},

		layoutInit: function () {

			this._oModel.setProperty("/profiles_ch", Util.getTableVariants("POCH"));
			this._oModel.setProperty("/profiles_ver", Util.getTableVariants("POEV"));

			this.setupTable("idInvoicePayment", "PIVL", "NOVECO.UI5_PMWB_SRV.PurchaseInvList", "col_inv", "/rows_inv");
			this.setupTable("idChanges", "POCH", "NOVECO.UI5_PMWB_SRV.PurchaseChanges", "col_ch", "/rows_ch");
			this.setupTable("idVersions", "POEV", "NOVECO.UI5_PMWB_SRV.PurchaseVersions", "col_ver", "/rows_ver");
		},

		setChangeMode: function (bEdit) {
			this._oModel.setProperty("/edit", bEdit);
			if (bEdit) {
				this.byId("kpiPanel").addStyleClass("editMode");
			} else {
				this.byId("kpiPanel").removeStyleClass("editMode");
			}
		},

		setupTable: function (idTable, sHandle, sMetaTable, sColumnDataPath, sRowsPath) {
			const oTable = this.byId(idTable);
			oTable.bindRows({
				path: sRowsPath
			});
			const columns = Util.getTableColumns(sHandle);
			this.refreshColumns(columns, idTable, sMetaTable, sColumnDataPath);
		},

		refreshColumns: function (columns, idTable, sMetaTable, sColumnDataPath) {
			const oTable = this.byId(idTable);
			const colList = columns?.length ? columns : Util.metadataColumns(sMetaTable, this);
			this._oModel.setProperty("/" + sColumnDataPath, colList);
			oTable.bindColumns({
				path: "/" + sColumnDataPath,
				factory: function (sId, oContext) {
					return this.columnFactory(oContext.getObject(), idTable);

				}.bind(this)
			});
		},

		getHeader: function (refreshList = true) {
			this._selOrder = undefined;
			if (refreshList) {
				Util.setGlobalVar("GV_PURCH_ORDER_DETAILS_700", " ", this.getOwnerComponent().getModel("mainModel"));
				Util.setGlobalVar("GV_VENDOR_PO_DETAILS_700", " ", this.getOwnerComponent().getModel("mainModel"));
			}

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/actionPO", {
				method: "GET",
				urlParameters: {
					Action: "GET_HDR",
					Value: ""
				},
				success: function (oData, response) {

					this._oModel.setProperty("/ui", oData.actionPO);
					this._oModel.setProperty("/vendor_sel", JSON.parse(oData.actionPO.VendorsJSON));
					this._oModel.setProperty("/po_sel", JSON.parse(oData.actionPO.PoJSON));
					this.byId("idInvoicePayment").getColumns()[0].setVisible(oData.actionPO.CashManagementActive); // show/hide column for cash management enabled; 

					this.getData();
					Util.setBusyTabPanel(false);
				}.bind(this)
			});
		},

		onIconTabBarSelect: function (event) {

			Util.setGlobalVar("PO_DETAILS-ACTIVETAB", event.getParameters("selectedKey").key, this.getOwnerComponent().getModel("mainModel"));
			this.getHeader(false); // dont refresh drop down tables

		},

		getData: function () {
			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.read("/PO_KPISet", {
				success: function (oData) {
					this._oModel.setProperty("/kpi", oData.results[0]);
					Charts.setChart_21(oData.results[0], "id10", this);
				}.bind(this)
			});

			oDataModel.read("/PurchaseInvListSet", {
				success: function (oData) {
					const columns = this._oModel.getProperty("/col_inv");
					const sumRow = oData.results.reduce(function (acc, row) {
						columns
							.filter(x => x.sum)
							.forEach(function (col) {
								if (acc[col.name]) { acc[col.name] = +acc[col.name] + +row[col.name]; }
								else { acc[col.name] = +row[col.name]; }

							});
						return acc;

					}, {});
					oData.results.push(sumRow);
					this._oModel.setProperty("/rows_inv", oData.results);

				}.bind(this),
			});

			oDataModel.read("/PurchaseChangesSet", {
				success: function (oData) {
					this._oModel.setProperty("/rows_ch", oData.results);
				}.bind(this)
			});

			oDataModel.read("/PurchaseVersionsSet", {
				success: function (oData) {
					this._oModel.setProperty("/rows_ver", oData.results);
				}.bind(this)
			});

			dynTable.loadTable({
				type: "PO_DELIV_SHED",
				no_chart: true,
				editable: true,
				styleField: "cellstyles",
				totDecimal: 2,
				change: function (event) {

					const value = Util.valueToNumber(event.getParameter("value")),
						field = event.getSource().getBindingInfo("value").binding.getPath().toUpperCase(),
						index_row = event.getSource().getParent().getIndex() + 1;

					if (Util.isDelClean()) { event.getSource().setValue(0); }

					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/actionPO", {
						method: "GET",
						urlParameters: {
							Action: "HANDLE_PO_CHANGE",
							Value: `${index_row},${field},${value}`
						},
						success: function (oData) {
							this._oModel.setProperty("/ui", oData.actionPO);
							sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
							this.getData();
							if (oData.actionPO.DistStatusLight) {
								Util.blockPanel(true);
							} else {
								Util.blockPanel(false);
							}
						}.bind(this)
					});

				}.bind(this)
			}, this.byId("idDeliverySh"), this)
				.then(function (dynData) {
					this._oModel.setProperty("/dynData", dynData);
				}.bind(this));
		},

		columnFactory: function (oContext, sTabId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext.label;
			const bVisible = oContext.visible;
			let iLen = oContext.length;
			let sColumnWidth;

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

			const oDateFormat = new sap.ui.model.type.Date({
				pattern: "dd.MM.yyyy"
			});

			let oType;
			if (sType.includes("Decimal")) {
				oType = Util.floatType(0);
			} else if (sType.includes("DateTime")) {
				oType = oDateFormat;
			} else {
				oType = new sap.ui.model.type.String();
			}

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type: oType,
					formatter: function (v) {
						return +v === 0 ? null : v; // hide 0 values
					}
				},
				wrapping: false,
			});

			const iconStatus = new sap.ui.core.Icon({
				src: {
					path: "PayStatus",
					formatter: function (v) {
						let icon;
						switch (v) {
							case "@2O@":
								icon = "sap-icon://sys-cancel-2";
								break;
							case "@01@":
								icon = "sap-icon://sys-enter-2";
								break;
							case "@1A@":
								icon = "sap-icon://warning2";
								break;
							default:
								icon = null;
						}
						return icon;
					}
				},
				color: {
					path: "PayStatus",
					formatter: function (v) {
						let color;
						switch (v) {
							case "@2O@":
								color = "Negative";
								break;
							case "@01@":
								color = "Positive";
								break;
							case "@1A@":
								color = "Critical";
								break;
							default:
								color = null;
						}
						return color;
					}
				},
				width: "15px",
				visible: true
			});

			const triggerHyperLink = (oEvent, colName) => {

				let UrlParam, sControl, UrlString;

				const oRow = oEvent.getSource().getParent().getBindingContext().getObject();
				const dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
					pattern: "yyyyMMdd"
				});

				if (colName === "InvBelnr") {
					UrlParam = [oRow.InvBelnr, dateFormat.format(oRow.InvDate)].toString();
					sControl = "INV_BELNR";
					UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
					sap.m.URLHelper.redirect(UrlString, true);
				} else if (colName === "PaymntBelnr") {
					UrlParam = [oRow.PaymntBelnr, dateFormat.format(oRow.PaymntDate)].toString();
					sControl = "PAYMNT_BELNR";

					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/backendfunction", {
						method: "GET",
						urlParameters: {
							Action: "GET",
							Name: "GET",
							Value: "BUKRS"
						},
						success: function (oData, response) {
							UrlParam = [UrlParam, oData.results[0].Value].toString();
							UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
							sap.m.URLHelper.redirect(UrlString, true);
						},
						error: function (oError) { }
					});
				}
			};

			const lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: new sap.ui.model.type.String()
				},
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass("hyperLinkRiskColor");

			const isHyperlink = ["InvBelnr", "PaymntBelnr"].includes(sName);
			const isIcon = sName === "PayStatus";

			let template = textFld;
			if (isIcon) {
				template = iconStatus;
			}
			if (isHyperlink) {
				template = lnkDrilDown;
			}

			let hAlign = "Begin";
			if (isIcon) {
				hAlign = "Center";
			}
			if (sType?.includes("Decimal")) {
				hAlign = "End";
			}

			const column = new sap.ui.table.Column(sTabId + sName, {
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
				template,
				hAlign,
			});

			return column;

		}

	});

});