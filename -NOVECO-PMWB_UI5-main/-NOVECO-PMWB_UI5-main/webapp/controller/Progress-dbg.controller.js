sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"sap/ui/table/Column",
	"sap/ui/unified/Currency",
	"sap/m/Text",
	"sap/ui/model/type/String",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/chartExpendButton"

], function (Controller, Filter, Column, Currency, Text, String, Charts, Util, chartFullScreen) {
	"use strict";

	// var progressPath;

	return Controller.extend("com.noveco.pmwb.controller.Progress", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("resources", "init", this.resInit, this);

			const oView = this.getView();
			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(function () {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});
			oView.setModel(oDataModel);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			this.getView().setModel(this._uiModel, "header");


			this._oModel = new sap.ui.model.json.JSONModel();
			this._oModel.setData({
				poc: [],
				poc_past: []
			});

			// Charts.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOC"));
			// Charts.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOCPast"));

			// chartFullScreen.initExpandButton('idProgressChartPanel1', 'htmlControl1', 'idProgressChartContainer1', this);
			// chartFullScreen.initExpandButton('idProgressChartPanel2', 'htmlControl2', 'idProgressChartContainer2', this);

			this._alternative = false;

			this.byId("idProgressChartPanel2").attachBrowserEvent("dblclick", function (event) {
				// 
				if (!this._alternative) { this._alternative = true; }
				else { this._alternative = false; }
				this.byId("idPOCPast").destroyFeeds();
				const oFeeds = this.setFeeds();
				const vizProperties = {
					plotArea: {
						plotArea: {
							dataPointStyle: {
								rules: Charts.charRule(["BCWP"])
							}
						},
						primaryValuesColorPalette: this._alternative ? ["#005694", "#940f00"] : ["#005694", "#00940a"],
						secondaryValuesColorPalette: ["#e6d4fa"]
					}
				};

				this.byId("idPOCPast").vizUpdate({
					feeds: oFeeds,
					properties: vizProperties
				});

			}.bind(this));

		},

		resInit: function () {
			Charts.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOC"));
			Charts.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOCPast"));

			chartFullScreen.initExpandButton("idProgressChartPanel1", "htmlControl1", "idProgressChartContainer1", this);
			chartFullScreen.initExpandButton("idProgressChartPanel2", "htmlControl2", "idProgressChartContainer2", this);
		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("resources", "init", this.resInit, this);
		},

		onReset: function () {
			const skipList = [];
			Util.resetModel(this._oModel, skipList);
			this._oModel.refresh(false);
			this.byId("idProgressTable").unbindRows();
			this.byId("idProgressTable").unbindColumns();
		},

		setFeeds: function () {

			const oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": this._alternative ? ["BCWP", "ACWP"] : ["BCWP", "BCWS"]
			}));

			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis2",
				"type": "Measure",
				"values": this._alternative ? ["Cost Variance"] : ["Sched.Var"]
			}));

			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));
			return oFeeds;
		},

		onTreeRowSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_PROJ_PROGRESS")) {
				return;
			}
			this.fillTable();

		},

		onToolBarBtnPressed: function (event) {

			const pressed = event.getParameter("pressed");
			const action = event.getSource().data().Action;
			let bRight, bLeft;

			if (action === "LEFT") {
				bLeft = pressed;
				bRight = !bLeft;
			} else {
				bRight = pressed;
				bLeft = !bRight;
			}

			this.byId("idLeft").setPressed(bLeft);
			this.byId("idRight").setPressed(bRight);

			this.fillTable();

		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_PROJ_PROGRESS")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_PROJ_PROGRESS", this.getOwnerComponent().getModel("mainModel"));
			this.fillTable();
		},

		setGraphsProperties: function () {
			// POC Past
			const vizProperties = {
				plotArea: {
					dataShape: {
						primaryAxis: ["line", "line", "bar"]
					},
					plotArea: {
						dataPointStyle: {
							rules: Charts.charRule(["BCWP"])
						}
					},
					primaryValuesColorPalette: this._alternative ? ["#005694", "#940f00"] : ["#005694", "#00940a"],
					secondaryValuesColorPalette: ["#e6d4fa"],
				}
			};

			const oMeasures = [{
				name: "BCWS",
				value: "{ path: 'BcwsC', formater: '.formatFloat'}"
			}, {
				name: "BCWP",
				value: "{ path: 'BcwpC', formater: '.formatFloat'}"
			}, {
				name: "ACWP",
				value: "{ path: 'AcwpC', formater: '.formatFloat'}"
			}, {
				name: "Sched.Var",
				value: "{ path: 'SchedVarianceCum', formater: '.formatFloat'}"
			}, {
				name: "Cost Variance",
				value: "{ path: 'CostVariance', formater: '.formatFloat'}"
			}];

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				measures: oMeasures,
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				data: {
					path: "/c23"
				}
			});

			const oFeeds = this.setFeeds();

			this.byId("idPOCPast").vizUpdate({
				feeds: oFeeds,
				data: oDataset,
				properties: vizProperties
			});
		},

		fillTable: function () {

			this._oModel.setData({
				poc: [],
				poc_past: []
			});

			Promise.all([
				this.functionCall("alv_data", "ALV"),
				this.functionCall("graph_data", "GRAPH", () => {

					const d = new Date();

					function calcData(array) {
						const myarray = array.reduce(function (acc, element, index) {

							const isEmpty = (checkValue) => {
								if (+element[checkValue] === 0 && index > 0) { delete element[checkValue]; }
							};

							Object.keys(element).forEach((x) => {
								if (x === "PlanAggrC" || x === "ActAggrC" || x === "CalcAggrC") { element[x] = parseFloat(element[x]).toFixed(2); }
								else if (x === "BcwsC" || x === "BcwsC" || x === "BcwpC" || x === "AcwpC" || x === "SchedVarianceCum") { element[x] = parseFloat(element[x]).toFixed(0); }

							});

							isEmpty("AcwpC");
							isEmpty("PlanAggrC");
							isEmpty("CalcAggrC");
							isEmpty("ActAggrC");

							element.BcwpCum = element.BcwpC;
							element.BcwsCum = element.BcwsC;

							if (+element.Buper <= +d.toISOString().substring(0, 7).replace("-", "")) {
								element.SchedVariance = (+element.Bcwp - +element.Bcws).toString();
								element.SchedVarianceCum = (+element.BcwpC - +element.BcwsC).toString();
								element.CostVariance = (+element.Bcwp - +element.Acwp).toString();
								isEmpty("BcwpCum");
								isEmpty("BcwsCum");
							}
							acc.push(element);
							return acc;
						}, []);
						return myarray;
					}

					// this._oModel.oData['c23'] = calcData(this._oModel.oData.graph_data);
					this._oModel.setProperty("/c23", calcData(this._oModel.oData.graph_data));

					const kpiParameters = {
						"Plan POC,%": "PlanAggrC",
						"Actual POC,%": "ActAggrC",
						"Calculated POC,%": "CalcAggrC",
						"BCWS": "BcwsC",
						"BCWP": "BcwpC",
						"ACWP": "AcwpC",
						"Schedule Var.": "SchedVarianceCum"

						// "Profit(%)": "ProfitHist"
					};
					const kpiColumns = {
						"columnName": "PeriodName",
						"columnId": "Buper"
					};

					this._oModel.setProperty("/alv_data", calcData(this._oModel.oData.alv_data));

					const tabParams = {
						dynTable: this.byId("idProgressTable"),
						myarray: this._oModel.oData.alv_data,
						kpiColumns: kpiColumns,
						kpiParameters: kpiParameters,
						vShowSumRow: false,
						vShowSumCol: false,
						vFractionDigits: 2,
						hideZero: true
					};

					Util.dynTable(tabParams);
					this.setGraphsProperties();

					// this._oModel.refresh(false);
					Util.setBusyTabPanel(false);
				})
			])
				.then((actionList) => {
					actionList.forEach((action) => {
						if (action) { action(); }
					});
				});
		},

		functionCall: function (path, type, callFunc) {

			const oModel = this.getOwnerComponent().getModel("mainModel");
			return new Promise(
				function (resolve, reject) {
					oModel.callFunction(
						"/getProgress", {
						method: "GET",
						urlParameters: {
							type: type,
							option: this.byId("idRight").getPressed()
						},
						success: function (oData, response) {
							// this._oModel.oData[path] = oData.results;
							this._oModel.setProperty("/" + path, oData.results);
							resolve(callFunc);
						}.bind(this)
					});
				}.bind(this));
		},

		columnFactory: function (sId, oContext) {
			const sName = oContext.getProperty("name");
			const sType = oContext.getProperty("type");
			const sSemantics = oContext.getProperty("sap:semantics");
			const bVisible = oContext.getProperty("sap:visible") !== "false";
			let iLen = oContext.getProperty("maxLength");
			let sColumnWidth = "5rem";

			function specialTemplate() {
				if (sType.indexOf("Decimal") >= 0) {

					return new Text({
						text: {
							text: {
								path: sName,
								type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String()
							},
							formatter: function (value) {

								if (value && +value < 0) { this.addClass("negativeNumber"); }
								// if (+value === 0)
								// 	console.log('00 value');
							}
						},
					});

				}
				return null;
			}

			iLen = iLen ? parseInt(iLen, 10) : 10;

			if (iLen > 50) {
				sColumnWidth = "15rem";
			} else if (iLen > 9) {
				sColumnWidth = "7rem";
			}

			return new Column(sId, {
				visible: bVisible && sSemantics !== "unit-of-measure" && sSemantics !== "currency-code",
				sortProperty: oContext.getProperty("sap:sortable") === "true" ? sName : null,
				filterProperty: oContext.getProperty("sap:filterable") === "true" ? sName : null,
				width: sColumnWidth,
				label: new sap.m.Label({
					text: sName //"{/#ProgressLines/" + sName + "/@sap:label}"
				}),

				hAlign: sType && sType.indexOf("Decimal") >= 0 ? "End" : "Begin",
				template: specialTemplate() || new Text({
					text: {
						text: {
							path: sName,
							type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String()
						},
						formatter: function (value, currency) {

							if (value && +value < 0) { this.addClass("negativeNumber"); }
							// if (+value === 0)
							// 	console.log('0 value');
						}
					}

				})
			});
		}

	});

});