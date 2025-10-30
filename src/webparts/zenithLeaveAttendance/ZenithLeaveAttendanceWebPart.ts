import * as React from 'react';
// FIX: Import createRoot and Root from react-dom/client for React 18 support.
import { createRoot, Root } from 'react-dom/client';
import { Version } from '@microsoft/sp-core-library';
import {
  IPropertyPaneConfiguration,
  PropertyPaneTextField
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { SPComponentLoader } from '@microsoft/sp-loader';

import * as strings from 'ZenithLeaveAttendanceWebPartStrings';
import ZenithLeaveAttendance from './components/ZenithLeaveAttendance';
import { IZenithLeaveAttendanceProps } from './components/IZenithLeaveAttendanceProps';

export interface IZenithLeaveAttendanceWebPartProps {
  description: string;
}

export default class ZenithLeaveAttendanceWebPart extends BaseClientSideWebPart<IZenithLeaveAttendanceWebPartProps> {

  // FIX: Store the React root to manage rendering and unmounting in React 18.
  private _root: Root;

  public constructor() {
    super();
    // Load bootstrap CSS and JS. Using a constructor is a simple way for this example.
    // A better approach for production might be to override onInit.
    SPComponentLoader.loadCss('https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css');
    SPComponentLoader.loadCss('https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css');
    SPComponentLoader.loadScript('https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js', { globalExportsName: 'bootstrap' });
  }

  public render(): void {
    const element: React.ReactElement<IZenithLeaveAttendanceProps> = React.createElement(
      ZenithLeaveAttendance,
      {
        // FIX: this.properties should exist on the web part. Assuming previous error was a cascade.
        description: this.properties.description
      }
    );

    // FIX: Updated rendering to use the React 18 createRoot API.
    // This correctly handles initial rendering and subsequent updates.
    if (!this._root) {
      // FIX: this.domElement should exist on the web part. Assuming previous error was a cascade.
      this._root = createRoot(this.domElement);
    }
    this._root.render(element);
  }

  protected onDispose(): void {
    // FIX: Correctly unmount the React component using the root's unmount method.
    if (this._root) {
      this._root.unmount();
      this._root = undefined;
    }
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: [
            {
              groupName: strings.BasicGroupName,
              groupFields: [
                PropertyPaneTextField('description', {
                  label: strings.DescriptionFieldLabel
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
