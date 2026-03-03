sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/custom/Input",
], function (Controller, Util, Input) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.ProjectNotes", {

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this._uiModel = this.getOwnerComponent().getModel("headerModel");

			this.getView().setModel(this._oModel);
			this.getView().setModel(this._uiModel, "header");

			this._oModel.setProperty("/edit", false);

			this.byId("idProjNotes").attachEvent("change", function (event) {

				const text = event.getParameter("value").split("\n");
				// check if length 132 char
				const sendStr = JSON.stringify({
					text: text
				});

				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/updProjectNote", {
					method: "GET",
					urlParameters: {
						project_note: sendStr
					},
					success: function (oData, response) {
						sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
					}.bind(this),
					error: function (oError) { }
				});

			}.bind(this));

			this.byId("idProjComments").attachEvent("change", function (event) {

				const text = event.getParameter("value").split("\n");
				// check if length 132 char
				const sendStr = text.toString();

				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/updProjectComment", {
					method: "GET",
					urlParameters: {
						project_comment: sendStr
					},
					success: function (oData, response) {
						sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
					}.bind(this),
					error: function (oError) { }
				});

			}.bind(this));

			this.byId("idProjNotes").attachEvent("liveChange", function (event) {
				this.changesMade();
			}.bind(this));

			this.byId("idProjComments").attachEvent("liveChange", function (event) {
				this.changesMade();
			}.bind(this));

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this);
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			const param = {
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

		changesMade: function () {

			if (!this._uiModel.oData.toolBar.btnSave) {
				Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X", this.getOwnerComponent().getModel("mainModel"),
					function () {
						sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
					});
			}
		},

		onTabSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_PROJECT_NOTES")) {
				return;
			}

			Util.setGlobalVar("T1-ACTIVETAB", "TAB_PROJECT_NOTES", this.getOwnerComponent().getModel("mainModel"));
			this.fetchData();
			this.setChangeMode(Util.editMode());
		},
		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_PROJECT_NOTES")) {
				return;
			}
			this.fetchData();
		},

		fetchData() {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const nodeType = Util.getProjectDescription();

			oModel.read("/ProjectNotesSet", {
				success: function (oData) {
					const text = oData.results.map(row => row.TDLINE).join("\n");
					this._oModel.setProperty("/text", text);
					Util.setBusyTabPanel(false);
				}.bind(this),
				error: function () {
					Util.setBusyTabPanel(false);
				}
			});

			oModel.read("/MasterDataSet", {
				success: function (oData) {
					if (nodeType) {
						oData.results[0].Type = nodeType.Type;
						oData.results[0].Description = nodeType.Description;
					}
					oData.results[0].ProjId = Util.getProjectId();
					this._oModel.setProperty("/master", oData.results[0]);
				}.bind(this),
				error: function () {
					Util.setBusyTabPanel(false);
				}
			});

			if (nodeType && nodeType.Type === "PD") {
				oModel.read("/MasterDataCommentsSet", {
					success: function (oData) {
						this._oModel.setProperty("/Comments", oData.results[0].Comments);
					}.bind(this)
				});
			}

		},

		editToggle: function (c, e, d) {
			if (Util.navigationCheck("TAB_PROJECT_NOTES")) { this.setChangeMode(d.edit); }
		},

		setChangeMode: function (bEdit) {
			this._oModel.setProperty("/edit", bEdit);
		},

		onReset: function () {
			this._oModel.setData({});
			this._oModel.setProperty("/edit", false);
		},

		onCommentDialog: function (event, textValue) {

			let cellValue, sId;
			if (typeof event === "object") {
				sId = event.getSource().getId(); //event.target.parentElement.parentElement.id;
				const oCell = sap.ui.getCore().byId(sId);
				cellValue = oCell.getProperty("value");
			} else {
				sId = event;
				cellValue = textValue;
			}

			const dialog = new sap.m.Dialog({
				title: "Comments",
				type: "Message",
				contentWidth: "900px",
				resizable: true,
				draggable: true,
				content: [
					new sap.m.TextArea("confirmDialogTextarea", {
						width: "100%",
						editable: false,
						placeholder: "Add note (optional)",
						value: cellValue,
						growing: true,
						rows: 15
					})
				],
				beginButton: new sap.m.Button({
					text: "Ok",
					type: "Accept",
					press: () => {
						dialog.close();
					}
				}),
				afterClose: function () {
					dialog.destroy();
				}
			})
				.addStyleClass("sapUiSizeCompact")
				.addStyleClass("intervalDialog")
				.addStyleClass("maxTextHeight");

			dialog.open();

		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			const iLen = oContext.maxLength ? parseInt(oContext.maxLength, 10) : 10;
			let sColumnWidth = "5rem";

			switch (sType) {
				case "Edm.String":
					if (sName === "Description") {
						sColumnWidth = "20rem";
					} else if (iLen >= 15) {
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

			const isTextOnlyField = function () {
				if (sName === "FcastComments" || sName === "Slstar" || sName === "Skostl") { return true; }
				else { return false; }
			};

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type: sType.indexOf("Decimal") >= 0 ? Util.floatType(2) : new sap.ui.model.type.String()
				},
				wrapping: false
			})
				.addStyleClass("novTxtLeftMargin")
				.addStyleClass(sName === "FcastComments" ? "dblClick" : "noDblClick");

			const commentInputTextField = () => {
				if (sName === "FcastComments") {
					return new Input({
						value: {
							path: sName,
							type: isTextOnlyField() ? new sap.ui.model.type.String() : Util.floatType(2)
						},
						width: "100%",
						textAlign: sap.ui.core.TextAlign.Left,
						showValueHelp: true,
						showValueHelpIcon: true,
						valueHelpRequest: (oEvent) => {
							this.onCommentDialog(oEvent);
						},
						editable: false,
					})
						.addStyleClass("txtOnly")
						.addStyleClass("dblClick");
				}
				return null;
			};

			let hAlign;

			if (["ExceptionIndicator", "CtcNegative", "Zeroed", "IconDetails"].includes(sName)) {
				hAlign = "Center";
			} else if (sType?.includes("Decimal")) {
				hAlign = "End";
			} else {
				hAlign = "Begin";
			}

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
				template: commentInputTextField() || textFld,
				hAlign
			});

		}

	});

});